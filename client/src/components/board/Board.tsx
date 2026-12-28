import React, { useEffect, useCallback, useMemo, useReducer, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { DndContext, DragOverlay, closestCenter } from "@dnd-kit/core";
import type { CollisionDetection, DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "sonner";

import { createColumnApi, deleteColumnApi, updateColumnApi } from "../../services/api/columns.api";
import { deleteTaskApi, reorderTaskApi } from "../../services/api/tasks.api";
import { getBoardApi } from "../../services/api/board.api";
import { updateTaskMetaApi } from "../../services/api/workflow.api";
import {
  createTransitionApi,
  deleteTransitionApi,
  getTransitionsApi,
  saveLayoutApi,
  updateTransitionApi,
} from "../../services/api/transitions.api";
import type { StagePosition, Transition } from "../../types/transition";
import { canMove } from "../../utils/flow";
import { getErrorMessage } from "../../utils/user";
import { useProjectRoom } from "../../hooks/useProjectRoom";
import { ProcessCanvas } from "./ProcessCanvas";
import { TaskCardOverlay } from "./TaskCard";
import type { Column } from "../../types/column";
import type { Task } from "../../types/task";
import { boardReducer, initialState } from "./boardReducer";
import { dropAnimation, useBoardSensors } from "./dnd";
import { getOneProjectApi } from "../../services/api/projects.api";
import { CloseIcon, PlusIcon } from "../ui/Icons";
import { BoardContext } from "../../contexts/board/BoardContext";
import { useAuth } from "../../hooks/useAuth";
import { useProjectMembers } from "../../hooks/useProjectMembers";
import { ProjectTabs } from "../project/ProjectTabs";
import TaskModal from "./TaskModal";
import "../../css/Board.css";
import { socket } from "../../socket/socket";
import { ProjectMembers } from "../project/ProjectMembers";

// над чужим этапом цель — сам этап, внутри своего — соседняя карточка.
// Холст может ехать под курсором, поэтому положение этапов берём из DOM,
// а не из замеров, которые dnd-kit сделал в начале перетаскивания
const detectCollisions: CollisionDetection = (args) => {
  const pointer = args.pointerCoordinates;
  if (!pointer) return [];
  const { x, y } = pointer;

  const stage = args.droppableContainers.find((c) => {
    const rect = c.data.current?.type === "column" && c.node.current?.getBoundingClientRect();
    return rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  });
  if (!stage) return [];

  const columnId = stage.data.current?.columnId;
  if (args.active.data.current?.columnId !== columnId) return [{ id: stage.id }];

  // меряем от курсора: летящая карточка не масштабируется вместе с холстом
  const measured = args.droppableRects.get(stage.id);
  const live = stage.node.current!.getBoundingClientRect();
  const left = x - (measured ? live.left - measured.left : 0);
  const top = y - (measured ? live.top - measured.top : 0);
  return closestCenter({
    ...args,
    collisionRect: { left, right: left, top, bottom: top, width: 0, height: 0 },
    droppableContainers: args.droppableContainers.filter(
      (c) => c.data.current?.type === "task" && c.data.current.columnId === columnId,
    ),
  });
};

interface Props {
  projectId: number;
}

export const Board = ({ projectId }: Props) => {
  const [state, dispatch] = useReducer(boardReducer, initialState);
  const { columns, loading, error, adding, newColumnName } = state;

  const [transitions, setTransitions] = useState<Transition[]>([]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const [searchParams] = useSearchParams();
  // ссылка вида /projects/1?task=5 (например, из «Моих задач») сразу открывает задачу
  const [openTaskId, setOpenTaskId] = useState<number | null>(
    () => Number(searchParams.get("task")) || null,
  );
  const closeTask = useCallback(() => setOpenTaskId(null), []);
  const { user } = useAuth();
  const { members } = useProjectMembers(projectId);
  const [project, setProject] = useState<{
    name?: string;
    description?: string | null;
    role?: "OWNER" | "MEMBER";
  } | null>(null);

  const sensors = useBoardSensors(5);
  // перерисовка заставляет dnd-kit заново найти этап под курсором
  const [, refreshTarget] = useReducer((n: number) => n + 1, 0);
  useProjectRoom(projectId);

  useEffect(() => {
    getOneProjectApi(projectId).then(setProject).catch(console.error);
  }, [projectId]);

  // silent — обновить данные, не размонтируя холст
  const loadBoard = useCallback(
    async (silent = false) => {
      try {
        if (!silent) dispatch({ type: "SET_LOADING", payload: true });
        const [board, links] = await Promise.all([
          getBoardApi(projectId),
          getTransitionsApi(projectId),
        ]);
        dispatch({ type: "SET_COLUMNS", payload: board });
        setTransitions(links);
        if (!silent) dispatch({ type: "SET_ERROR", payload: null });
      } catch (error) {
        console.error(error);
        dispatch({ type: "SET_ERROR", payload: "Не удалось загрузить доску" });
      } finally {
        dispatch({ type: "SET_LOADING", payload: false });
      }
    },
    [projectId],
  );

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    const handleTaskCreated = (task: Task) => {
      console.log("SOCKET: task-created received", task);
      dispatch({ type: "ADD_TASK", payload: { columnId: task.columnId, task } });
    };

    const handleTaskUpdated = (task: Task) => {
      console.log("SOCKET: task-updated received", task);
      dispatch({ type: "UPDATE_TASK", payload: { columnId: task.columnId, task } });
    };

    const handleTaskDeleted = ({ columnId, taskId }: { columnId: number; taskId: number }) => {
      console.log("SOCKET: task-deleted received", { columnId, taskId });
      dispatch({ type: "DELETE_TASK", payload: { columnId, taskId } });
    };

    const handleTasksReordered = ({ columnId, tasks }: { columnId: number; tasks: Task[] }) => {
      console.log("SOCKET: tasks-reordered received", { columnId, tasks });
      dispatch({ type: "REORDER_TASKS", payload: { columnId, tasks } });
    };

    const handleColumnCreated = (column: Column) => {
      console.log("SOCKET: column-created received", column);
      dispatch({ type: "ADD_COLUMN", payload: column });
    };

    const handleColumnUpdated = (column: Column) => {
      dispatch({ type: "UPDATE_COLUMN", payload: column });
    };

    const handleTasksUpdated = (tasks: Task[]) => {
      dispatch({ type: "UPSERT_TASKS", payload: tasks });
    };

    const handleColumnDeleted = (deletedColumn: { id: number }) => {
      console.log("SOCKET: column-deleted received", deletedColumn);
      dispatch({ type: "DELETE_COLUMN", payload: deletedColumn.id });
    };

    const handleColumnsReordered = (reorderedColumns: Column[]) => {
      console.log("SOCKET: columns-reordered received", reorderedColumns);
      if (!reorderedColumns || !Array.isArray(reorderedColumns)) {
        console.error("Invalid reordered columns data:", reorderedColumns);
        return;
      }
      dispatch({ type: "REORDER_COLUMNS", payload: reorderedColumns });
    };

    const handleLayout = (positions: StagePosition[]) => {
      dispatch({ type: "SET_LAYOUT", payload: positions });
    };

    socket.on("transitions-changed", setTransitions);
    socket.on("columns-layout", handleLayout);
    socket.on("task-created", handleTaskCreated);
    socket.on("task-updated", handleTaskUpdated);
    socket.on("task-deleted", handleTaskDeleted);
    socket.on("tasks-reordered", handleTasksReordered);
    socket.on("column-created", handleColumnCreated);
    socket.on("column-updated", handleColumnUpdated);
    socket.on("column-deleted", handleColumnDeleted);
    socket.on("columns-reordered", handleColumnsReordered);
    socket.on("tasks-updated", handleTasksUpdated);

    return () => {
      socket.off("transitions-changed", setTransitions);
      socket.off("columns-layout", handleLayout);
      socket.off("task-created", handleTaskCreated);
      socket.off("task-updated", handleTaskUpdated);
      socket.off("task-deleted", handleTaskDeleted);
      socket.off("tasks-reordered", handleTasksReordered);
      socket.off("column-created", handleColumnCreated);
      socket.off("column-updated", handleColumnUpdated);
      socket.off("column-deleted", handleColumnDeleted);
      socket.off("columns-reordered", handleColumnsReordered);
      socket.off("tasks-updated", handleTasksUpdated);
    };
  }, []);

  useEffect(() => {
    const handleConnect = () => console.log("Socket connected:", socket.id);
    const handleDisconnect = () => console.log("Socket disconnected");
    const handleConnectError = (error: Error) => console.error("Socket connection error:", error);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
    };
  }, []);

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveTask(columns.flatMap((c) => c.tasks).find((t) => t.id === active.id) ?? null);
  };

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    setActiveTask(null);
    if (!over) return;

    const taskId = Number(active.id);
    const fromId = Number(active.data.current?.columnId);
    const toId = Number(over.data.current?.columnId);

    if (fromId !== toId) {
      if (!canMove(transitions, fromId, toId)) {
        toast.error("Между этими этапами нет стрелки — процесс не разрешает переход");
        return;
      }
      dispatch({ type: "MOVE_TASK", payload: { taskId, fromId, toId } });
      try {
        await updateTaskMetaApi(projectId, taskId, { columnId: toId });
      } catch (error) {
        toast.error(getErrorMessage(error, "Не удалось перенести задачу"));
        await loadBoard(true);
      }
      return;
    }

    const tasks = columns.find((c) => c.id === fromId)?.tasks ?? [];
    const oldIndex = tasks.findIndex((t) => t.id === taskId);
    const newIndex = tasks.findIndex((t) => t.id === over.id);
    if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return;

    const reordered = arrayMove(tasks, oldIndex, newIndex).map((task, idx) => ({
      ...task,
      position: idx + 1,
    }));
    dispatch({ type: "REORDER_TASKS", payload: { columnId: fromId, tasks: reordered } });
    try {
      await reorderTaskApi(projectId, fromId, taskId, newIndex + 1);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось сохранить порядок задач"));
      await loadBoard(true);
    }
  };

  const handleAddColumn = async () => {
    if (!newColumnName.trim()) return;

    try {
      const newColumn = await createColumnApi(projectId, newColumnName.trim());
      dispatch({ type: "ADD_COLUMN", payload: newColumn });
      dispatch({ type: "SET_NEW_COLUMN_NAME", payload: "" });
      dispatch({ type: "SET_ADDING", payload: false });
      dispatch({ type: "SET_ERROR", payload: null });
    } catch (error) {
      console.error(error);
      dispatch({ type: "SET_ERROR", payload: "Не удалось создать этап" });
    }
  };

  const handleDeleteColumn = useCallback(async (columnId: number) => {
    try {
      dispatch({ type: "SET_ERROR", payload: null });
      dispatch({ type: "DELETE_COLUMN", payload: columnId });
      await deleteColumnApi(projectId, columnId);
    } catch (error) {
      console.error(error);
      dispatch({ type: "SET_ERROR", payload: "Не удалось удалить этап" });
      await loadBoard(true);
    }
  }, [projectId, loadBoard]);

  const handleUpdateColumn = useCallback(async (columnId: number, newName: string) => {
    try {
      dispatch({ type: "SET_ERROR", payload: null });
      await updateColumnApi(projectId, columnId, newName);
      dispatch({ type: "UPDATE_COLUMN", payload: { id: columnId, name: newName } });
    } catch (error) {
      console.error(error);
      dispatch({ type: "SET_ERROR", payload: "Не удалось обновить этап" });
      throw error;
    }
  }, [projectId]);

  const handleTaskDelete = useCallback(
    async (columnId: number, taskId: number) => {
      await deleteTaskApi(projectId, columnId, taskId);
    },
    [projectId],
  );

  const handlers = useMemo(
    () => ({
      onDelete: handleDeleteColumn,
      onUpdate: handleUpdateColumn,
      onTaskDelete: handleTaskDelete,
    }),
    [handleDeleteColumn, handleUpdateColumn, handleTaskDelete],
  );

  const handleConnect = async (fromId: number, toId: number) => {
    try {
      await createTransitionApi(projectId, fromId, toId);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось провести стрелку"));
    }
  };

  const handleRenameTransition = useCallback(
    async (id: number, label: string) => {
      try {
        await updateTransitionApi(projectId, id, label);
      } catch (error) {
        toast.error(getErrorMessage(error, "Не удалось подписать стрелку"));
      }
    },
    [projectId],
  );

  const handleRemoveTransition = useCallback(
    async (id: number) => {
      try {
        await deleteTransitionApi(projectId, id);
      } catch (error) {
        toast.error(getErrorMessage(error, "Не удалось удалить стрелку"));
      }
    },
    [projectId],
  );

  const handleLayoutChange = async (positions: StagePosition[]) => {
    dispatch({ type: "SET_LAYOUT", payload: positions });
    try {
      await saveLayoutApi(projectId, positions);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось сохранить расположение"));
    }
  };

  const handleAddClick = (e: React.MouseEvent) => {
    e.preventDefault();
    dispatch({ type: "SET_ADDING", payload: true });
  };

  const handleCancelAdd = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.preventDefault();
    dispatch({ type: "SET_ADDING", payload: false });
    dispatch({ type: "SET_NEW_COLUMN_NAME", payload: "" });
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Загрузка доски...</p>
      </div>
    );
  }

  return (
    <div className="board page">
      <div className="board-header page-header">
        <div>
          <h1 className="page-title">{project?.name || "Доска"}</h1>
          {project?.description && (
            <p className="page-subtitle">{project.description}</p>
          )}
        </div>
        <ProjectMembers projectId={projectId} myRole={project?.role ?? null} />
      </div>

      <div className="board-toolbar">
        <ProjectTabs projectId={projectId} />
        <button
          className={`chip-toggle ${onlyMine ? "active" : ""}`}
          onClick={() => setOnlyMine((v) => !v)}
          aria-pressed={onlyMine}
        >
          <span className="chip-toggle-dot" />
          Только мои задачи
        </button>
      </div>

      {error && (
        <div className="alert board-alert">
          <span>{error}</span>
          <button onClick={() => dispatch({ type: "SET_ERROR", payload: null })}>
            <CloseIcon width={16} height={16} />
          </button>
        </div>
      )}

      <BoardContext.Provider
        value={{
          projectId,
          myId: user?.id ?? null,
          members,
          columns,
          transitions,
          dragFrom: activeTask?.columnId ?? null,
          onlyMine,
          reportError: (message) => dispatch({ type: "SET_ERROR", payload: message }),
          openTask: setOpenTaskId,
        }}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={detectCollisions}
          // прокручиваем только список задач: сдвиг страницы уводит холст из-под курсора
          autoScroll={{ canScroll: (el) => el.classList.contains("tasks") }}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveTask(null)}
        >
          <div className="flow-wrap">
            <ProcessCanvas
              columns={columns}
              transitions={transitions}
              handlers={handlers}
              onConnect={handleConnect}
              onRename={handleRenameTransition}
              onRemove={handleRemoveTransition}
              onLayout={handleLayoutChange}
              onPan={refreshTarget}
            >
              {adding ? (
                <div className="add-column-form panel">
                  <input
                    className="input"
                    type="text"
                    value={newColumnName}
                    onChange={(e) => 
                      dispatch({ type: "SET_NEW_COLUMN_NAME", payload: e.target.value })
                    }
                    onKeyDown={(e: React.KeyboardEvent) => {
                      if (e.key === "Enter") handleAddColumn();
                      if (e.key === "Escape") handleCancelAdd(e);
                    }}
                    placeholder="Название этапа"
                    autoFocus
                  />
                  <div className="add-column-actions">
                    <button className="btn btn-sm" onClick={handleCancelAdd} type="button">
                      Отмена
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={handleAddColumn}
                      type="button"
                      disabled={!newColumnName.trim()}
                    >
                      Добавить
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  className="btn btn-sm btn-primary"
                  onClick={handleAddClick}
                  type="button"
                >
                  <PlusIcon width={16} height={16} /> Добавить этап
                </button>
              )}
            </ProcessCanvas>
          </div>

          {createPortal(
            <DragOverlay dropAnimation={dropAnimation}>
              {activeTask ? <TaskCardOverlay task={activeTask} /> : null}
            </DragOverlay>,
            document.body,
          )}
        </DndContext>

        {openTaskId !== null && <TaskModal taskId={openTaskId} onClose={closeTask} />}
      </BoardContext.Provider>
    </div>
  );
};
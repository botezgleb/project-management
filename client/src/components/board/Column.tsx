import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { createTaskApi } from "../../services/api/tasks.api";
import TaskCard from "./TaskCard";
import { toast } from "sonner";
import { canMove } from "../../utils/flow";
import { CheckIcon, PlusIcon } from "../ui/Icons";
import { ColumnMenu } from "./ColumnMenu";
import { useBoard } from "../../hooks/useBoard";
import { getErrorMessage, getInitials } from "../../utils/user";
import type { Column } from "../../types/column";
import type { Task } from "../../types/task";
import "../../css/Column.css";

export interface ColumnHandlers {
  onDelete: (columnId: number) => Promise<void>;
  onUpdate: (columnId: number, newName: string) => Promise<void>;
  onTaskDelete: (columnId: number, taskId: number) => Promise<void>;
}

interface Props extends ColumnHandlers {
  column: Column & { tasks: Task[] };
}

export default function ColumnComponent({
  column,
  onDelete,
  onUpdate,
  onTaskDelete,
}: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(column.name);
  const [adding, setAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const { projectId, transitions, dragFrom, onlyMine, myId } = useBoard();

  // фильтр «Только мои»: перетаскивание выключаем, позиции считаются по полному списку
  const visibleTasks = onlyMine
    ? column.tasks.filter((t) => t.assignees.some((a) => a.id === myId))
    : column.tasks;

  const { setNodeRef, isOver } = useDroppable({
    id: `column-${column.id}`,
    data: { type: "column", columnId: column.id },
  });

  // пока тащат задачу, показываем, куда её пускает процесс
  const dropClass =
    dragFrom === null || dragFrom === column.id
      ? ""
      : canMove(transitions, dragFrom, column.id)
        ? `drop-allowed ${isOver ? "drop-over" : ""}`
        : "drop-denied";

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    try {
      await createTaskApi(newTaskTitle, newTaskDescription, column.id, projectId);
      setNewTaskTitle("");
      setNewTaskDescription("");
      setAdding(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Не удалось создать задачу"));
    }
  };

  const handleUpdateColumn = async () => {
    if (!editName.trim() || editName === column.name) {
      setIsEditing(false);
      return;
    }
    await onUpdate(column.id, editName.trim());
    setIsEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      className={`column panel ${dropClass}`}
    >
      <div
        className={`column-header ${isEditing ? "nodrag" : "is-draggable"}`}
      >
        <span className="column-station" aria-hidden />

        {isEditing ? (
          <input
            className="input column-name-input"
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleUpdateColumn}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleUpdateColumn();
              if (e.key === "Escape") setIsEditing(false);
            }}
            autoFocus
          />
        ) : (
          <>
            <h3 onDoubleClick={() => setIsEditing(true)}>{column.name}</h3>
            {column.isDone && (
              <span className="badge badge-success" title="Задачи на этом этапе считаются выполненными">
                <CheckIcon width={14} height={14} /> финал
              </span>
            )}
            <span className="column-count">
              {onlyMine ? `${visibleTasks.length}/${column.tasks.length}` : column.tasks.length}
            </span>
            <div className="column-actions nodrag">
              {column.responsible && (
                <span
                  className="avatar column-responsible"
                  title={`Ответственный: ${column.responsible.name}`}
                >
                  {getInitials(column.responsible.name)}
                </span>
              )}
              <ColumnMenu
                column={column}
                onRename={() => setIsEditing(true)}
                onDelete={() => {
                  if (window.confirm(`Удалить этап «${column.name}» вместе с задачами?`)) {
                    onDelete(column.id);
                  }
                }}
              />
            </div>
          </>
        )}
      </div>

      <div className={`tasks ${visibleTasks.length > 4 ? "nowheel" : ""}`}>
        <SortableContext items={column.tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              columnId={column.id}
              onDelete={onTaskDelete}
              dragDisabled={onlyMine}
            />
          ))}
        </SortableContext>

        {visibleTasks.length === 0 && !adding && (
          <div className="tasks-empty">{onlyMine ? "Ваших задач нет" : "Нет задач"}</div>
        )}
      </div>

      {adding ? (
        <div className="add-task-form">
          <input
            className="input"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Название задачи"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleAddTask();
              }
              if (e.key === "Escape") setAdding(false);
            }}
            autoFocus
          />
          <textarea
            className="input"
            value={newTaskDescription}
            onChange={(e) => setNewTaskDescription(e.target.value)}
            placeholder="Описание (необязательно)"
            rows={2}
          />
          <div className="add-task-actions">
            <button className="btn btn-sm" onClick={() => setAdding(false)}>
              Отмена
            </button>
            <button
              className="btn btn-sm btn-primary"
              onClick={handleAddTask}
              disabled={!newTaskTitle.trim()}
            >
              Добавить
            </button>
          </div>
        </div>
      ) : (
        <button className="add-task-btn" onClick={() => setAdding(true)}>
          <PlusIcon /> Добавить задачу
        </button>
      )}
    </div>
  );
}

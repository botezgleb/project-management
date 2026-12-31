import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { DndContext, DragOverlay, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "sonner";
import { BoardContext } from "../BoardContext";
import { useAuth } from "@/features/auth/useAuth";
import { canMove } from "../model/flow";
import type { ColumnWithTasks } from "../types/column";
import type { Task } from "../types/task";
import type { StagePosition, Transition } from "../types/transition";
import { CheckIcon } from "@/shared/ui/Icons";
import { detectCollisions, dropAnimation, useBoardSensors } from "../model/dnd";
import { ProcessCanvas } from "./ProcessCanvas";
import { TaskCardOverlay } from "./TaskCard";

const ANYA = { id: 1, name: "Аня", username: null };
const MARK = { id: 2, name: "Марк", username: null };
const BLOCKER = 1;
const BLOCKED = 3;

interface DemoState {
  columns: ColumnWithTasks[];
  transitions: Transition[];
}

const task = (
  id: number,
  columnId: number,
  title: string,
  extra: Partial<Task> = {},
): Task => ({
  id,
  title,
  columnId,
  position: id,
  createdById: 0,
  createdAt: "",
  completed: false,
  completedAt: null,
  dueDate: null,
  assignees: [],
  subtasksTotal: 0,
  subtasksDone: 0,
  blockedBy: [],
  isBlocked: false,
  ...extra,
});

const stage = (
  id: number,
  name: string,
  tasks: Task[],
  isDone = false,
): ColumnWithTasks => ({
  id,
  name,
  projectId: 0,
  position: id,
  isDone,
  tasks,
});

const arrow = (
  id: number,
  fromId: number,
  toId: number,
  label: string | null = null,
) => ({
  id,
  fromId,
  toId,
  label,
});

const WIDE: Record<number, [number, number]> = {
  1: [200, 0],
  2: [0, 290],
  3: [400, 290],
  4: [200, 540],
};
// на телефоне схема без ветвления, чтобы карточки остались читаемыми
const NARROW: Record<number, [number, number]> = {
  1: [0, 0],
  3: [0, 290],
  4: [0, 540],
};

const createDemo = (narrow: boolean): DemoState => {
  const at = narrow ? NARROW : WIDE;
  const design = task(BLOCKER, narrow ? 3 : 2, "Макет профиля", {
    assignees: [ANYA],
    subtasksTotal: 5,
    subtasksDone: 2,
  });
  const columns = [
    stage(1, "Бэклог", [
      task(2, 1, "Вход по почте", { assignees: [MARK] }),
      task(BLOCKED, 1, "Экран профиля", {
        blockedBy: [{ id: BLOCKER, title: design.title, completed: false }],
        isBlocked: true,
      }),
    ]),
    stage(2, "Дизайн", [design]),
    stage(
      3,
      "Разработка",
      narrow ? [design] : [task(4, 3, "Поиск по проектам")],
    ),
    stage(4, "Готово", [], true),
  ];
  const transitions = [
    arrow(1, 1, 2),
    arrow(2, 1, 3),
    arrow(3, 2, 4),
    arrow(4, 3, 4),
    arrow(5, 4, 3, narrow ? null : "нашли ошибку"),
  ];
  return {
    columns: columns
      .filter((c) => at[c.id])
      .map((c) => ({ ...c, x: at[c.id][0], y: at[c.id][1] })),
    transitions: transitions.filter((t) => at[t.fromId] && at[t.toId]),
  };
};

// те же правила, что на сервере: блокировка снимается, когда выполнена задача-блокер
const refreshBlocks = (columns: ColumnWithTasks[]) => {
  const tasks = new Map(columns.flatMap((c) => c.tasks).map((t) => [t.id, t]));
  return columns.map((c) => ({
    ...c,
    tasks: c.tasks.map((t) => {
      if (!t.blockedBy.length) return t;
      const blockedBy = t.blockedBy
        .filter((b) => tasks.has(b.id))
        .map((b) => ({ ...b, completed: tasks.get(b.id)!.completed }));
      return {
        ...t,
        blockedBy,
        isBlocked: blockedBy.some((b) => !b.completed),
      };
    }),
  }));
};

const narrowQuery = window.matchMedia("(max-width: 640px)");
const subscribe = (callback: () => void) => {
  narrowQuery.addEventListener("change", callback);
  return () => narrowQuery.removeEventListener("change", callback);
};

const Demo = ({
  narrow,
  onReset,
}: {
  narrow: boolean;
  onReset: () => void;
}) => {
  const navigate = useNavigate();
  const { isAuth } = useAuth();
  const sensors = useBoardSensors(5);
  const [{ columns, transitions }, setState] = useState(() =>
    createDemo(narrow),
  );
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [nextId, setNextId] = useState(100);
  const [moved, setMoved] = useState(false);
  const [connected, setConnected] = useState(false);
  const [unblocked, setUnblocked] = useState(false);

  const updateColumns = (
    update: (columns: ColumnWithTasks[]) => ColumnWithTasks[],
  ) => {
    const next = refreshBlocks(update(columns));
    if (next.some((c) => c.tasks.some((t) => t.id === BLOCKED && !t.isBlocked)))
      setUnblocked(true);
    setState((state) => ({ ...state, columns: next }));
  };

  const updateTransitions = (
    update: (transitions: Transition[]) => Transition[],
  ) =>
    setState((state) => ({ ...state, transitions: update(state.transitions) }));

  const denyBlocked = (t: Task) => {
    const names = t.blockedBy
      .filter((b) => !b.completed)
      .map((b) => `«${b.title}»`);
    toast.error(`Сначала нужно выполнить ${names.join(", ")}`);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const dragged = activeTask;
    setActiveTask(null);
    if (!over || !dragged) return;
    const fromId = dragged.columnId;
    const toId = Number(over.data.current?.columnId);

    if (fromId === toId) {
      updateColumns((prev) =>
        prev.map((c) => {
          if (c.id !== fromId) return c;
          const from = c.tasks.findIndex((t) => t.id === active.id);
          const to = c.tasks.findIndex((t) => t.id === over.id);
          return from < 0 || to < 0
            ? c
            : { ...c, tasks: arrayMove(c.tasks, from, to) };
        }),
      );
      return;
    }

    if (!canMove(transitions, fromId, toId)) {
      toast.error(
        "Между этими этапами нет стрелки. Проведите её — и переход откроется",
      );
      return;
    }
    const source = columns.find((c) => c.id === fromId);
    const target = columns.find((c) => c.id === toId);
    if (!source || !target) return;
    if (target.isDone && !dragged.completed && dragged.isBlocked) {
      denyBlocked(dragged);
      return;
    }
    const completed = target.isDone
      ? true
      : source.isDone
        ? false
        : dragged.completed;
    updateColumns((prev) =>
      prev.map((c) => {
        if (c.id === fromId)
          return { ...c, tasks: c.tasks.filter((t) => t.id !== dragged.id) };
        if (c.id === toId)
          return {
            ...c,
            tasks: [...c.tasks, { ...dragged, columnId: toId, completed }],
          };
        return c;
      }),
    );
    setMoved(true);
  };

  const handleConnect = (fromId: number, toId: number) => {
    if (transitions.some((t) => t.fromId === fromId && t.toId === toId)) {
      toast.error("Такая стрелка уже есть");
      return;
    }
    updateTransitions((prev) => [...prev, arrow(nextId, fromId, toId)]);
    setNextId(nextId + 1);
    setConnected(true);
  };

  const createTask = async (
    columnId: number,
    title: string,
    description: string,
  ) => {
    updateColumns((prev) =>
      prev.map((c) =>
        c.id === columnId
          ? {
              ...c,
              tasks: [
                ...c.tasks,
                task(nextId, columnId, title.trim(), {
                  description,
                  completed: Boolean(c.isDone),
                }),
              ],
            }
          : c,
      ),
    );
    setNextId(nextId + 1);
  };

  const setCompleted = async (taskId: number, completed: boolean) => {
    const current = columns
      .flatMap((c) => c.tasks)
      .find((t) => t.id === taskId);
    if (completed && current?.isBlocked) {
      denyBlocked(current);
      throw new Error("blocked");
    }
    updateColumns((prev) =>
      prev.map((c) => ({
        ...c,
        tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, completed } : t)),
      })),
    );
  };

  const handlers = {
    onDelete: async () => {},
    onUpdate: async (columnId: number, name: string) =>
      updateColumns((prev) =>
        prev.map((c) => (c.id === columnId ? { ...c, name } : c)),
      ),
    onTaskDelete: async (columnId: number, taskId: number) =>
      updateColumns((prev) =>
        prev.map((c) =>
          c.id === columnId
            ? { ...c, tasks: c.tasks.filter((t) => t.id !== taskId) }
            : c,
        ),
      ),
  };

  const handleLayout = (positions: StagePosition[]) =>
    updateColumns((prev) =>
      prev.map((c) => {
        const p = positions.find(({ id }) => id === c.id);
        return p ? { ...c, x: p.x, y: p.y } : c;
      }),
    );

  const openTask = () =>
    toast("В проекте здесь откроются описание, подзадачи и исполнители", {
      id: "demo-task",
      action: {
        label: isAuth ? "К проектам" : "Создать аккаунт",
        onClick: () => navigate(isAuth ? "/projects" : "/register"),
      },
    });

  const steps = [
    {
      done: moved,
      text: "Перетащите задачу на следующий этап: пустит только по стрелке",
    },
    {
      done: connected,
      text: "Потяните точку под этапом к другому — появится новый путь",
    },
    {
      done: unblocked,
      text: "Выполните «Макет профиля», и «Экран профиля» разблокируется",
    },
  ];

  return (
    <div className="demo">
      <div className="demo-steps">
        <h2>Это живая доска, попробуйте</h2>
        <ol>
          {steps.map(({ done, text }, i) => (
            <li key={text} className={done ? "is-done" : ""}>
              <span className="demo-step-mark">
                {done ? <CheckIcon aria-label="Готово" /> : i + 1}
              </span>
              {text}
            </li>
          ))}
        </ol>
      </div>

      <BoardContext.Provider
        value={{
          projectId: 0,
          myId: null,
          members: [],
          columns,
          transitions,
          dragFrom: activeTask?.columnId ?? null,
          onlyMine: false,
          reportError: () => {},
          openTask,
          createTask,
          setCompleted,
          demo: true,
        }}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={detectCollisions}
          autoScroll={{ canScroll: (el) => el.classList.contains("tasks") }}
          onDragStart={({ active }) =>
            setActiveTask(
              columns.flatMap((c) => c.tasks).find((t) => t.id === active.id) ??
                null,
            )
          }
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveTask(null)}
        >
          <div className="demo-canvas">
            <ProcessCanvas
              embedded
              columns={columns}
              transitions={transitions}
              handlers={handlers}
              onConnect={handleConnect}
              onRename={(id, label) =>
                updateTransitions((prev) =>
                  prev.map((t) => (t.id === id ? { ...t, label } : t)),
                )
              }
              onRemove={(id) =>
                updateTransitions((prev) => prev.filter((t) => t.id !== id))
              }
              onLayout={handleLayout}
            />
          </div>
          {createPortal(
            <DragOverlay dropAnimation={dropAnimation}>
              {activeTask ? <TaskCardOverlay task={activeTask} /> : null}
            </DragOverlay>,
            document.body,
          )}
        </DndContext>
      </BoardContext.Provider>

      <button type="button" className="btn btn-sm demo-reset" onClick={onReset}>
        Начать заново
      </button>
    </div>
  );
};

// доска на главной: можно трогать без регистрации, ничего не уходит на сервер
export const DemoBoard = () => {
  const narrow = useSyncExternalStore(subscribe, () => narrowQuery.matches);
  const [run, setRun] = useState(0);

  return (
    <Demo
      key={`${narrow}-${run}`}
      narrow={narrow}
      onReset={() => setRun((n) => n + 1)}
    />
  );
};

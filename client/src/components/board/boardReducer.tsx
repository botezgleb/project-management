import type { BoardState, BoardAction } from "./board.types";

export const initialState: BoardState = {
  columns: [],
  loading: true,
  error: null,
  adding: false,
  newColumnName: "",
  activeTaskId: null,
};

export const boardReducer = (
  state: BoardState,
  action: BoardAction,
): BoardState => {
  switch (action.type) {
    case "SET_COLUMNS":
      return { ...state, columns: action.payload };

    case "ADD_COLUMN": {
      const exists = state.columns.some((col) => col.id === action.payload.id);

      if (exists) {
        return state;
      }

      return {
        ...state,
        columns: [...state.columns, { ...action.payload, tasks: [] }],
      };
    }

    case "UPDATE_COLUMN":
      return {
        ...state,
        columns: state.columns.map((col) =>
          col.id === action.payload.id ? { ...col, ...action.payload } : col,
        ),
      };

    case "DELETE_COLUMN":
      return {
        ...state,
        columns: state.columns.filter((col) => col.id !== action.payload),
      };

    case "REORDER_COLUMNS":
      return {
        ...state,
        columns: action.payload.map((col) => ({
          ...col,
          tasks: state.columns.find((c) => c.id === col.id)?.tasks || [],
        })),
      };

    case "SET_LAYOUT": {
      const byId = new Map(action.payload.map((p) => [p.id, p]));
      return {
        ...state,
        columns: state.columns.map((col) => {
          const p = byId.get(col.id);
          return p ? { ...col, x: p.x, y: p.y } : col;
        }),
      };
    }

    // оптимистичный перенос: точные позиции пришлёт сервер
    case "MOVE_TASK": {
      const { taskId, fromId, toId } = action.payload;
      const task = state.columns.find((c) => c.id === fromId)?.tasks.find((t) => t.id === taskId);
      if (!task) return state;
      return {
        ...state,
        columns: state.columns.map((col) => {
          if (col.id === fromId) return { ...col, tasks: col.tasks.filter((t) => t.id !== taskId) };
          if (col.id === toId) return { ...col, tasks: [...col.tasks, { ...task, columnId: toId }] };
          return col;
        }),
      };
    }

    case "ADD_TASK":
      return {
        ...state,
        columns: state.columns.map((col) =>
          col.id === action.payload.columnId
            ? { ...col, tasks: [...col.tasks, action.payload.task] }
            : col,
        ),
      };

    case "UPDATE_TASK":
      return {
        ...state,
        columns: state.columns.map((col) =>
          col.id === action.payload.columnId
            ? {
                ...col,
                tasks: col.tasks.map((t) =>
                  t.id === action.payload.task.id ? action.payload.task : t,
                ),
              }
            : col,
        ),
      };

    case "DELETE_TASK":
      return {
        ...state,
        columns: state.columns.map((col) =>
          col.id === action.payload.columnId
            ? {
                ...col,
                tasks: col.tasks.filter((t) => t.id !== action.payload.taskId),
              }
            : col,
        ),
      };

    case "REORDER_TASKS":
      return {
        ...state,
        columns: state.columns.map((col) =>
          col.id === action.payload.columnId
            ? { ...col, tasks: action.payload.tasks }
            : col,
        ),
      };

    // точечное обновление задач (исполнители, выполнение, блокеры…)
    case "UPSERT_TASKS": {
      const byId = new Map(action.payload.map((t) => [t.id, t]));
      return {
        ...state,
        columns: state.columns.map((col) => {
          let changed = false;
          const tasks = col.tasks.map((t) => {
            const next = byId.get(t.id);
            // задача уехала в другую колонку — это придёт отдельным tasks-reordered
            if (next && next.columnId === col.id) {
              changed = true;
              return next;
            }
            return t;
          });
          return changed ? { ...col, tasks } : col;
        }),
      };
    }

    case "SET_LOADING":
      return { ...state, loading: action.payload };

    case "SET_ERROR":
      return { ...state, error: action.payload };

    case "SET_ADDING":
      return { ...state, adding: action.payload };

    case "SET_NEW_COLUMN_NAME":
      return { ...state, newColumnName: action.payload };

    case "SET_ACTIVE_TASK":
      return { ...state, activeTaskId: action.payload };

    default:
      return state;
  }
};

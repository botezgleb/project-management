import { createContext } from "react";
import type { ProjectMember } from "@/features/members/member.types";
import type { Transition } from "./types/transition";
import type { ColumnWithTasks } from "./types/column";

export interface BoardContextValue {
  projectId: number;
  myId: number | null;
  members: ProjectMember[];
  columns: ColumnWithTasks[];
  transitions: Transition[];
  // этап, из которого сейчас тащат задачу
  dragFrom: number | null;
  onlyMine: boolean;
  reportError: (message: string) => void;
  openTask: (taskId: number) => void;
  createTask: (columnId: number, title: string, description: string) => Promise<unknown>;
  setCompleted: (taskId: number, completed: boolean) => Promise<unknown>;
  // доска на главной: живёт только в браузере, без меню этапов
  demo?: boolean;
}

export const BoardContext = createContext<BoardContextValue | null>(null);

import { createContext } from "react";
import type { ProjectMember } from "../../types/member";
import type { Transition } from "../../types/transition";
import type { ColumnWithTasks } from "../../types/column";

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
}

export const BoardContext = createContext<BoardContextValue | null>(null);

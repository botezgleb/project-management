import type { Task } from "./task";
import type { PublicUser } from "@/features/friends/friends.types";

export interface Column {
  id: number;
  name: string;
  projectId: number;
  position: number;
  x?: number | null;
  y?: number | null;
  isDone?: boolean;
  responsibleId?: number | null;
  responsible?: PublicUser | null;
}

export interface ColumnWithTasks extends Column {
  tasks: Task[];
}

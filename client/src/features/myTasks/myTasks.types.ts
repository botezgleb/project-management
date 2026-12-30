import type { Task } from "@/features/board/types/task";

export interface MyTask extends Task {
  column: { id: number; name: string; isDone: boolean };
  project: { id: number; name: string };
}

export interface MyTasks {
  tasks: MyTask[];
  subtasks: {
    id: number;
    title: string;
    completed: boolean;
    task: { id: number; title: string };
    project: { id: number; name: string };
  }[];
}

import type { PublicUser } from "@/features/friends/friends.types";

export interface ProjectStats {
  totals: {
    tasks: number;
    completed: number;
    open: number;
    blocked: number;
    unassigned: number;
    subtasks: number;
    subtasksDone: number;
    completionRate: number;
  };
  byColumn: {
    id: number;
    name: string;
    isDone: boolean;
    responsible: PublicUser | null;
    total: number;
    completed: number;
  }[];
  byMember: {
    user: PublicUser;
    role: "OWNER" | "MEMBER";
    assigned: number;
    completed: number;
    open: number;
    blocked: number;
    subtasksAssigned: number;
    subtasksDone: number;
    responsibleFor: { id: number; name: string }[];
  }[];
  activity: { date: string; completed: number }[];
}

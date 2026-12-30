import type { PublicUser } from "@/features/friends/friends.types";

export interface ProjectMember extends PublicUser {
  role: "OWNER" | "MEMBER";
  joinedAt: string;
}

export interface ProjectEvent {
  project: { id: number; name: string } | null;
  by: PublicUser | null;
}

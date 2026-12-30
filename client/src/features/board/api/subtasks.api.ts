import api from "@/shared/api/api";
import type { Subtask } from "../types/task";

const base = (projectId: number) => `/projects/${projectId}`;

export const createSubtaskApi = async (
  projectId: number,
  taskId: number,
  title: string,
  parentId?: number | null,
) =>
  (await api.post<Subtask>(`${base(projectId)}/tasks/${taskId}/subtasks`, { title, parentId }))
    .data;

export const updateSubtaskApi = async (
  projectId: number,
  subtaskId: number,
  data: { title?: string; completed?: boolean; assigneeId?: number | null },
) => (await api.patch(`${base(projectId)}/subtasks/${subtaskId}`, data)).data;

export const deleteSubtaskApi = async (projectId: number, subtaskId: number) =>
  (await api.delete(`${base(projectId)}/subtasks/${subtaskId}`)).data;

import api from "@/shared/api/api";
import type { Column } from "../types/column";

const base = (projectId: number) => `/projects/${projectId}`;

export const createColumnApi = async (projectId: number, name: string) => {
  const response = await api.post(`/projects/${projectId}/column`, { name });

  return response.data;
};

export const getColumnsApi = async (projectId: number) => {
  const response = await api.get(`/projects/${projectId}/columns`);
  
  return response.data || [];
};

export const updateColumnApi = async (
  projectId: number,
  columnId: number,
  name: string,
) => {
  const response = await api.patch(
    `/projects/${projectId}/column/${columnId}`,
    { name },
  );

  return response.data;
};

export const deleteColumnApi = async (projectId: number, columnId: number) => {
  const response = await api.delete(`/projects/${projectId}/column/${columnId}`);

  return response.data;
};

export const updateColumnMetaApi = async (
  projectId: number,
  columnId: number,
  data: { name?: string; isDone?: boolean; responsibleId?: number | null },
) => (await api.patch<Column>(`${base(projectId)}/column/${columnId}`, data)).data;

export const assignAllColumnTasksApi = async (
  projectId: number,
  columnId: number,
  userId?: number,
) =>
  (
    await api.post<{ assigned: number; total: number }>(
      `${base(projectId)}/column/${columnId}/assign-all`,
      userId ? { userId } : {},
    )
  ).data;

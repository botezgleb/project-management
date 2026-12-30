import api from "@/shared/api/api";

const base = (projectId: number) => `/projects/${projectId}`;

export const addDependencyApi = async (projectId: number, taskId: number, dependsOnId: number) =>
  (await api.post(`${base(projectId)}/tasks/${taskId}/dependencies`, { dependsOnId })).data;

export const removeDependencyApi = async (
  projectId: number,
  taskId: number,
  dependsOnId: number,
) => (await api.delete(`${base(projectId)}/tasks/${taskId}/dependencies/${dependsOnId}`)).data;

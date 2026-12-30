import api from "@/shared/api/api";
import type { StagePosition, Transition } from "../types/transition";

export const getTransitionsApi = async (projectId: number) =>
  (await api.get<Transition[]>(`/projects/${projectId}/transitions`)).data;

export const createTransitionApi = async (projectId: number, fromId: number, toId: number) =>
  (await api.post<Transition>(`/projects/${projectId}/transitions`, { fromId, toId })).data;

export const updateTransitionApi = async (projectId: number, id: number, label: string) =>
  (await api.patch(`/projects/${projectId}/transitions/${id}`, { label })).data;

export const deleteTransitionApi = async (projectId: number, id: number) =>
  (await api.delete(`/projects/${projectId}/transitions/${id}`)).data;

export const saveLayoutApi = async (projectId: number, columns: StagePosition[]) =>
  (await api.patch(`/projects/${projectId}/columns/layout`, { columns })).data;

import api from "@/shared/api/api";
import type { ProjectStats } from "./stats.types";

export const getProjectStatsApi = async (projectId: number) =>
  (await api.get<ProjectStats>(`/projects/${projectId}/stats`)).data;

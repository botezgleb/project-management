import api from "@/shared/api/api";
import type { MyTasks } from "./myTasks.types";

export const getMyTasksApi = async () => (await api.get<MyTasks>("/users/me/tasks")).data;

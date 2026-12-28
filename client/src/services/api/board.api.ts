import { getColumnsApi } from "./columns.api";
import { getTasksApi } from "./tasks.api";
import type { Column, ColumnWithTasks } from "../../types/column";
import type { Task } from "../../types/task";

// этапы проекта вместе с задачами
export const getBoardApi = async (projectId: number): Promise<ColumnWithTasks[]> => {
  const columns: Column[] = await getColumnsApi(projectId);
  return Promise.all(
    columns.map(async (column) => {
      const tasks: Task[] = (await getTasksApi(projectId, column.id)).data ?? [];
      return { ...column, tasks: tasks.sort((a, b) => a.position - b.position) };
    }),
  );
};

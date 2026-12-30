import { handleRequest } from "../../common/handleRequest";
import {
  getMyTasksService,
  getProjectStatsService,
} from "./stats.service";

export const getProjectStatsController = handleRequest((_req, _u, projectId) =>
  getProjectStatsService(projectId),
);

export const getMyTasksController = handleRequest((_req, userId) => getMyTasksService(userId));

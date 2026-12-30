import { handleRequest } from "../../common/handleRequest";
import {
  createSubtaskService,
  deleteSubtaskService,
  updateSubtaskService,
} from "./subtask.service";

export const createSubtaskController = handleRequest(
  (req, _u, projectId) => createSubtaskService(projectId, req.params.taskId, req.body ?? {}),
  201,
);

export const updateSubtaskController = handleRequest((req, userId, projectId) =>
  updateSubtaskService(projectId, req.params.subtaskId, req.body ?? {}, userId),
);

export const deleteSubtaskController = handleRequest((req, _u, projectId) =>
  deleteSubtaskService(projectId, req.params.subtaskId),
);

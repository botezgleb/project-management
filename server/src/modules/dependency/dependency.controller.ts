import { handleRequest } from "../../common/handleRequest";
import {
  addDependencyService,
  removeDependencyService,
} from "./dependency.service";

export const addDependencyController = handleRequest(
  (req, _u, projectId) =>
    addDependencyService(projectId, req.params.taskId, req.body?.dependsOnId),
  201,
);

export const removeDependencyController = handleRequest((req, _u, projectId) =>
  removeDependencyService(projectId, req.params.taskId, req.params.dependsOnId),
);

import { handleRequest } from "../../common/handleRequest";
import {
  createTransitionService,
  deleteTransitionService,
  getTransitionsService,
  saveLayoutService,
  updateTransitionService,
} from "./transition.service";

export const getTransitionsController = handleRequest((_req, _u, projectId) =>
  getTransitionsService(projectId),
);

export const createTransitionController = handleRequest(
  (req, _u, projectId) => createTransitionService(projectId, req.body ?? {}),
  201,
);

export const updateTransitionController = handleRequest((req, _u, projectId) =>
  updateTransitionService(projectId, req.params.transitionId, req.body?.label),
);

export const deleteTransitionController = handleRequest((req, _u, projectId) =>
  deleteTransitionService(projectId, req.params.transitionId),
);

export const saveLayoutController = handleRequest((req, _u, projectId) =>
  saveLayoutService(projectId, req.body?.columns),
);

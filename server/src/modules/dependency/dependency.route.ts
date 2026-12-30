import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import {
  addDependencyController,
  removeDependencyController,
} from "./dependency.controller";

const router = Router();

router.post("/:projectId/tasks/:taskId/dependencies", authMiddleware, projectAccessMiddleware, addDependencyController);
router.delete(
  "/:projectId/tasks/:taskId/dependencies/:dependsOnId",
  authMiddleware,
  projectAccessMiddleware,
  removeDependencyController,
);

export default router;

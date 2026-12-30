import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import { columnAccessMiddleware } from "../../common/middleware/columnAccess.middleware";
import {
  createTaskController,
  deleteTaskController,
  getTaskDetailsController,
  getTasksController,
  reorderTaskController,
  updateTaskController,
  updateTaskMetaController,
} from "./task.controller";

const router = Router();

router.get("/:projectId/tasks/:taskId", authMiddleware, projectAccessMiddleware, getTaskDetailsController);
router.patch("/:projectId/tasks/:taskId", authMiddleware, projectAccessMiddleware, updateTaskMetaController);
router.post(
  "/:projectId/column/:columnId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  createTaskController,
);
router.get(
  "/:projectId/column/:columnId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  getTasksController,
);
router.put(
  "/:projectId/column/:columnId/:taskId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  updateTaskController,
);
router.delete(
  "/:projectId/column/:columnId/:taskId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  deleteTaskController,
);
router.patch(
  "/:projectId/column/:columnId/:taskId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  reorderTaskController,
);

export default router;

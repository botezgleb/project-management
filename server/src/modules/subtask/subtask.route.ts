import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import {
  createSubtaskController,
  deleteSubtaskController,
  updateSubtaskController,
} from "./subtask.controller";

const router = Router();

router.post("/:projectId/tasks/:taskId/subtasks", authMiddleware, projectAccessMiddleware, createSubtaskController);
router.patch("/:projectId/subtasks/:subtaskId", authMiddleware, projectAccessMiddleware, updateSubtaskController);
router.delete("/:projectId/subtasks/:subtaskId", authMiddleware, projectAccessMiddleware, deleteSubtaskController);

export default router;

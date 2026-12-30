import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import {
  createTransitionController,
  deleteTransitionController,
  getTransitionsController,
  saveLayoutController,
  updateTransitionController,
} from "./transition.controller";

const router = Router();

router.get("/:projectId/transitions", authMiddleware, projectAccessMiddleware, getTransitionsController);
router.post("/:projectId/transitions", authMiddleware, projectAccessMiddleware, createTransitionController);
router.patch("/:projectId/transitions/:transitionId", authMiddleware, projectAccessMiddleware, updateTransitionController);
router.delete("/:projectId/transitions/:transitionId", authMiddleware, projectAccessMiddleware, deleteTransitionController);
router.patch("/:projectId/columns/layout", authMiddleware, projectAccessMiddleware, saveLayoutController);

export default router;

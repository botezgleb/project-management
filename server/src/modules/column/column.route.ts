import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import { columnAccessMiddleware } from "../../common/middleware/columnAccess.middleware";
import {
  assignAllColumnTasksController,
  createColumnController,
  deleteColumnController,
  getColumnsController,
  reorderColumnsController,
  updateColumnController,
} from "./column.controller";

const router = Router();

router.post(
  "/:projectId/column",
  authMiddleware,
  projectAccessMiddleware,
  createColumnController,
);
router.get(
  "/:projectId/columns",
  authMiddleware,
  projectAccessMiddleware,
  getColumnsController,
);
router.patch(
  "/:projectId/column/:columnId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  updateColumnController,
);
router.delete(
  "/:projectId/column/:columnId",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  deleteColumnController,
);
router.post(
  "/:projectId/column/:columnId/assign-all",
  authMiddleware,
  projectAccessMiddleware,
  columnAccessMiddleware,
  assignAllColumnTasksController,
);
router.patch(
  "/:projectId/columns/reorder",
  authMiddleware,
  projectAccessMiddleware,
  reorderColumnsController,
);

export default router;

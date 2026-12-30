import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import { getProjectStatsController } from "./stats.controller";

const router = Router();

router.get(
  "/:projectId/stats",
  authMiddleware,
  projectAccessMiddleware,
  getProjectStatsController,
);

export default router;

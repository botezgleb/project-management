import { Router } from "express";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { getMyTasksController } from "../stats/stats.controller";
import {
  getProfileController,
  getPublicProfileController,
  updateProfileController,
} from "./user.controller";

const router = Router();

router.get("/me", authMiddleware, getProfileController);
router.patch("/me", authMiddleware, updateProfileController);
router.get("/me/tasks", authMiddleware, getMyTasksController);
router.get("/:userId", authMiddleware, getPublicProfileController);

export default router;

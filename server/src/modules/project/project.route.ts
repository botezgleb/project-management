import { Router } from "express";
import { ProjectRole } from "@prisma/client";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import { projectRoleMiddleware } from "../../common/middleware/projectRole.middleware";
import {
  createProjectController,
  deleteProjectController,
  getOneProjectController,
  getProjectsController,
  updateProjectController,
} from "./project.controller";

const router = Router();

router.post("/", authMiddleware, createProjectController);
router.get("/", authMiddleware, getProjectsController);
router.get(
  "/:projectId",
  authMiddleware,
  projectAccessMiddleware,
  getOneProjectController,
);
router.delete(
  "/:projectId",
  authMiddleware,
  projectAccessMiddleware,
  projectRoleMiddleware([ProjectRole.OWNER]),
  deleteProjectController,
);
router.patch(
  "/:projectId",
  authMiddleware,
  projectAccessMiddleware,
  projectRoleMiddleware([ProjectRole.OWNER]),
  updateProjectController,
);

export default router;

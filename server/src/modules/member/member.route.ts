import { Router } from "express";
import { ProjectRole } from "@prisma/client";
import { authMiddleware } from "../../common/middleware/auth.middleware";
import { projectAccessMiddleware } from "../../common/middleware/projectAccess.middleware";
import { projectRoleMiddleware } from "../../common/middleware/projectRole.middleware";
import {
  addMemberController,
  getMembersController,
  removeMemberController,
} from "./member.controller";

const router = Router();

router.get(
  "/:projectId/members",
  authMiddleware,
  projectAccessMiddleware,
  getMembersController,
);
router.post(
  "/:projectId/members",
  authMiddleware,
  projectAccessMiddleware,
  projectRoleMiddleware([ProjectRole.OWNER]),
  addMemberController,
);
router.delete(
  "/:projectId/members/:userId",
  authMiddleware,
  projectAccessMiddleware,
  removeMemberController,
);

export default router;

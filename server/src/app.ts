import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./modules/auth/auth.route";
import columnRouter from "./modules/column/column.route";
import dependencyRouter from "./modules/dependency/dependency.route";
import friendsRouter from "./modules/friends/friends.route";
import memberRouter from "./modules/member/member.route";
import projectRouter from "./modules/project/project.route";
import statsRouter from "./modules/stats/stats.route";
import subtaskRouter from "./modules/subtask/subtask.route";
import taskRouter from "./modules/task/task.route";
import transitionRouter from "./modules/transition/transition.route";
import userRouter from "./modules/user/user.route";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRouter);
// всё, что живёт внутри проекта: /api/projects/:projectId/...
app.use("/api/projects", [
  projectRouter,
  memberRouter,
  columnRouter,
  taskRouter,
  subtaskRouter,
  dependencyRouter,
  transitionRouter,
  statsRouter,
]);
app.use("/api/friends", friendsRouter);
app.use("/api/users", userRouter);

export default app;

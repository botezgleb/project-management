import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import "dotenv/config";
import type { AccessJwtPayload } from "../modules/auth/auth.types";
import { prisma } from "../common/prisma";

let io: Server;

export const initSocket = (server: any) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    // в комнату проекта пускаем только его участников
    socket.on("join-project", async (projectId: unknown, token: unknown, ack: unknown) => {
      const reply = (ok: boolean) => {
        if (typeof ack === "function") ack(ok);
      };

      try {
        const secret = process.env.ACCESS_SECRET_KEY;
        if (typeof token !== "string" || !secret || !Number.isInteger(projectId)) return reply(false);

        const { userId } = jwt.verify(token, secret) as AccessJwtPayload;
        const member = await prisma.projectMember.findUnique({
          where: { projectId_userId: { projectId: projectId as number, userId } },
          select: { id: true },
        });
        if (!member) return reply(false);

        await socket.join(`project-${projectId}`);
        reply(true);
      } catch {
        reply(false);
      }
    });

    socket.on("leave-project", (projectId: number) => {
      socket.leave(`project-${projectId}`);
    });

    // личная комната пользователя — для уведомлений (заявки, добавление в проект)
    socket.on("authenticate", (token: unknown) => {
      for (const room of socket.rooms) {
        if (room.startsWith("user-")) socket.leave(room);
      }

      if (typeof token !== "string" || !process.env.ACCESS_SECRET_KEY) return;

      try {
        const decoded = jwt.verify(
          token,
          process.env.ACCESS_SECRET_KEY,
        ) as AccessJwtPayload;
        socket.join(`user-${decoded.userId}`);
      } catch {
        socket.emit("auth-error");
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });
};

export const getIO = () => {
  if (!io) throw new Error("Socket not initialized");
  return io;
};


export const notifyUser = (userId: number, event: string, payload?: unknown) => {
  if (!io) return;
  io.to(`user-${userId}`).emit(event, payload);
};

// исключённый участник перестаёт получать обновления проекта
export const kickFromProject = (userId: number, projectId: number) => {
  if (!io) return;
  io.in(`user-${userId}`).socketsLeave(`project-${projectId}`);
};

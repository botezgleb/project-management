import { prisma } from "../../common/prisma";
import { notifyUser } from "../../socket/socket";
import { assertNotBlocked } from "../dependency/dependency.service";
import {
  getProjectBrief,
  getTaskInProject,
  toPositiveInt,
} from "../project/projectGuards";
import { assertTransitionAllowed } from "../transition/transition.service";
import { getTaskWithRelations } from "./task.repository";
import { toTaskDTO } from "./taskDto";
import { emitColumnTasks, emitTaskUpdates } from "./taskEvents";

const publicUser = { id: true, name: true, username: true } as const;

// детали задачи для модалки
export const getTaskDetailsService = async (
  projectId: number,
  rawTaskId: unknown,
) => {
  const taskId = toPositiveInt(rawTaskId, "ID задачи");
  await getTaskInProject(projectId, taskId);

  const [task, subtasks, blockedBy, blocking] = await Promise.all([
    getTaskWithRelations(taskId),
    prisma.subtask.findMany({
      where: { taskId },
      select: {
        id: true,
        parentId: true,
        title: true,
        completed: true,
        position: true,
        assignee: { select: publicUser },
      },
      orderBy: [{ position: "asc" }, { id: "asc" }],
    }),
    prisma.taskDependency.findMany({
      where: { taskId },
      select: {
        dependsOn: {
          select: {
            id: true,
            title: true,
            completed: true,
            column: { select: { name: true } },
          },
        },
      },
    }),
    prisma.taskDependency.findMany({
      where: { dependsOnId: taskId },
      select: {
        task: {
          select: {
            id: true,
            title: true,
            completed: true,
            column: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const flatten = (t: {
    id: number;
    title: string;
    completed: boolean;
    column: { name: string };
  }) => ({
    id: t.id,
    title: t.title,
    completed: t.completed,
    columnName: t.column.name,
  });

  return {
    task: toTaskDTO(task!),
    subtasks,
    blockedBy: blockedBy.map((d) => flatten(d.dependsOn)),
    blocking: blocking.map((d) => flatten(d.task)),
  };
};

// выполнение, перенос, исполнители
export const updateTaskMetaService = async (
  projectId: number,
  rawTaskId: unknown,
  input: {
    completed?: unknown;
    columnId?: unknown;
    assigneeIds?: unknown;
    dueDate?: unknown;
  },
  actorId: number,
) => {
  const taskId = toPositiveInt(rawTaskId, "ID задачи");
  const task = await getTaskInProject(projectId, taskId);
  let touched = false;
  const moved =
    input.columnId !== undefined && Number(input.columnId) !== task.columnId;

  // перенос в другую колонку
  if (moved) {
    const targetId = toPositiveInt(input.columnId, "ID колонки");
    const target = await prisma.column.findFirst({
      where: { id: targetId, projectId },
      select: { id: true, isDone: true },
    });
    if (!target) throw new Error("Колонка не найдена");

    await assertTransitionAllowed(task.columnId, targetId);
    if (target.isDone && !task.completed) await assertNotBlocked(taskId);

    await prisma.$transaction(async (tx) => {
      const max = await tx.task.aggregate({
        where: { columnId: targetId },
        _max: { position: true },
      });

      // финальная колонка закрывает задачу, выход из неё — открывает
      const completed = target.isDone
        ? true
        : task.column.isDone
          ? false
          : task.completed;

      await tx.task.update({
        where: { id: taskId },
        data: {
          columnId: targetId,
          position: (max._max.position ?? 0) + 1,
          completed,
          completedAt: completed ? (task.completedAt ?? new Date()) : null,
        },
      });

      // закрываем «дыру» в старой колонке. Сдвиг в два шага, иначе
      // уникальный индекс (columnId, position) ловит временный конфликт
      await tx.task.updateMany({
        where: { columnId: task.columnId, position: { gt: task.position } },
        data: { position: { increment: 100000 } },
      });
      await tx.task.updateMany({
        where: { columnId: task.columnId, position: { gt: 100000 } },
        data: { position: { decrement: 100001 } },
      });
    });

    // сначала колонка назначения: у клиента задача не «пропадает» ни на миг
    await emitColumnTasks(projectId, targetId);
    await emitColumnTasks(projectId, task.columnId);
    touched = true;
  }

  // галочка «выполнено»
  // при переносе статус уже выставлен правилом колонки
  if (input.completed !== undefined && !moved) {
    const completed = Boolean(input.completed);
    if (completed !== task.completed) {
      if (completed) await assertNotBlocked(taskId);
      await prisma.task.update({
        where: { id: taskId },
        data: { completed, completedAt: completed ? new Date() : null },
      });
      touched = true;
    }
  }

  // исполнители (полная замена списка)
  if (input.assigneeIds !== undefined) {
    if (!Array.isArray(input.assigneeIds)) {
      throw new Error("assigneeIds должен быть массивом");
    }
    const ids = [
      ...new Set(
        input.assigneeIds.map((v) => toPositiveInt(v, "ID исполнителя")),
      ),
    ];

    const members = await prisma.projectMember.findMany({
      where: { projectId, userId: { in: ids } },
      select: { userId: true },
    });
    if (members.length !== ids.length) {
      throw new Error("Исполнителем может быть только участник проекта");
    }

    const before = await prisma.taskAssignee.findMany({
      where: { taskId },
      select: { userId: true },
    });

    await prisma.$transaction([
      prisma.taskAssignee.deleteMany({
        where: { taskId, userId: { notIn: ids } },
      }),
      prisma.taskAssignee.createMany({
        data: ids.map((userId) => ({ taskId, userId })),
        skipDuplicates: true,
      }),
    ]);

    const beforeIds = new Set(before.map((b) => b.userId));
    const added = ids.filter((id) => !beforeIds.has(id) && id !== actorId);
    if (added.length) {
      const project = await getProjectBrief(projectId);
      added.forEach((userId) =>
        notifyUser(userId, "task:assigned", {
          task: { id: taskId, title: task.title },
          project,
        }),
      );
    }
    touched = true;
  }

  if (input.dueDate !== undefined) {
    let dueDate: Date | null;

    if (input.dueDate === null || input.dueDate === "") {
      dueDate = null;
    } else if (typeof input.dueDate === "string") {
      const parsed = new Date(input.dueDate);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error("Некорректный формат dueDate");
      }

      dueDate = parsed;
    } else {
      throw new Error("dueDate должна быть строкой или null");
    }

    await prisma.task.update({
      where: { id: task.id },
      data: { dueDate },
    });
    touched = true;
  }

  if (touched) await emitTaskUpdates(projectId, [taskId]);

  return toTaskDTO((await getTaskWithRelations(taskId))!);
};

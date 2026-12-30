import { prisma } from "../../common/prisma";
import { notifyUser } from "../../socket/socket";
import {
  assertProjectMember,
  getProjectBrief,
  getTaskInProject,
  toPositiveInt,
} from "../project/projectGuards";
import { emitProjectEvent, emitTaskUpdates } from "../task/taskEvents";

const emitSubtasksChanged = async (projectId: number, taskId: number) => {
  emitProjectEvent(projectId, "subtasks-updated", { taskId });
  // счётчик «3/5» на карточке
  await emitTaskUpdates(projectId, [taskId]);
};

const getSubtaskInProject = async (projectId: number, subtaskId: number) => {
  const subtask = await prisma.subtask.findFirst({
    where: { id: subtaskId, task: { column: { projectId } } },
    include: { task: { select: { id: true, title: true } } },
  });
  if (!subtask) throw new Error("Подзадача не найдена");
  return subtask;
};

export const createSubtaskService = async (
  projectId: number,
  rawTaskId: unknown,
  input: { title?: unknown; parentId?: unknown },
) => {
  const taskId = toPositiveInt(rawTaskId, "ID задачи");
  await getTaskInProject(projectId, taskId);

  const title = String(input.title ?? "").trim();
  if (!title) throw new Error("Введите название подзадачи");
  if (title.length > 200) throw new Error("Слишком длинное название");

  let parentId: number | null = null;
  if (input.parentId !== undefined && input.parentId !== null) {
    parentId = toPositiveInt(input.parentId, "ID родительской подзадачи");
    const parent = await prisma.subtask.findFirst({
      where: { id: parentId, taskId },
    });
    if (!parent) throw new Error("Родительская подзадача не найдена");
  }

  const max = await prisma.subtask.aggregate({
    where: { taskId, parentId },
    _max: { position: true },
  });

  const subtask = await prisma.subtask.create({
    data: { taskId, parentId, title, position: (max._max.position ?? 0) + 1 },
  });

  await emitSubtasksChanged(projectId, taskId);
  return subtask;
};

export const updateSubtaskService = async (
  projectId: number,
  rawSubtaskId: unknown,
  input: { title?: unknown; completed?: unknown; assigneeId?: unknown },
  actorId: number,
) => {
  const subtaskId = toPositiveInt(rawSubtaskId, "ID подзадачи");
  const subtask = await getSubtaskInProject(projectId, subtaskId);

  const data: {
    title?: string;
    completed?: boolean;
    assigneeId?: number | null;
  } = {};

  if (input.title !== undefined) {
    const title = String(input.title).trim();
    if (!title) throw new Error("Введите название подзадачи");
    data.title = title;
  }

  if (input.completed !== undefined) data.completed = Boolean(input.completed);

  if (input.assigneeId !== undefined) {
    if (input.assigneeId === null) {
      data.assigneeId = null;
    } else {
      const assigneeId = toPositiveInt(input.assigneeId, "ID исполнителя");
      await assertProjectMember(projectId, assigneeId);
      data.assigneeId = assigneeId;
    }
  }

  if (Object.keys(data).length === 0)
    throw new Error("Нет данных для обновления");

  const updated = await prisma.subtask.update({
    where: { id: subtaskId },
    data,
  });

  // закрыли родителя — закрываем и всю ветку под ним
  if (data.completed === true) {
    let frontier = [subtaskId];
    while (frontier.length) {
      const children = await prisma.subtask.findMany({
        where: { parentId: { in: frontier } },
        select: { id: true },
      });
      frontier = children.map((c) => c.id);
      if (frontier.length) {
        await prisma.subtask.updateMany({
          where: { id: { in: frontier } },
          data: { completed: true },
        });
      }
    }
  }

  if (
    data.assigneeId &&
    data.assigneeId !== actorId &&
    data.assigneeId !== subtask.assigneeId
  ) {
    notifyUser(data.assigneeId, "subtask:assigned", {
      subtask: { id: subtaskId, title: updated.title },
      task: subtask.task,
      project: await getProjectBrief(projectId),
    });
  }

  await emitSubtasksChanged(projectId, subtask.taskId);
  return updated;
};

export const deleteSubtaskService = async (
  projectId: number,
  rawSubtaskId: unknown,
) => {
  const subtaskId = toPositiveInt(rawSubtaskId, "ID подзадачи");
  const subtask = await getSubtaskInProject(projectId, subtaskId);

  // дочерние удалятся каскадом
  await prisma.subtask.delete({ where: { id: subtaskId } });

  await emitSubtasksChanged(projectId, subtask.taskId);
  return { success: true };
};

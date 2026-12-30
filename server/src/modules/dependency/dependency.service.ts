import { prisma } from "../../common/prisma";
import { getTaskInProject, toPositiveInt } from "../project/projectGuards";
import { emitProjectEvent, emitTaskUpdates } from "../task/taskEvents";

export const assertNotBlocked = async (taskId: number) => {
  const blockers = await prisma.taskDependency.findMany({
    where: { taskId, dependsOn: { completed: false } },
    select: { dependsOn: { select: { title: true } } },
  });
  if (blockers.length) {
    const titles = blockers.map((b) => `«${b.dependsOn.title}»`).join(", ");
    throw new Error(`Сначала завершите: ${titles}`);
  }
};

// есть ли путь from → … → to по рёбрам «зависит от»
const dependsTransitively = async (fromTaskId: number, toTaskId: number) => {
  const seen = new Set<number>([fromTaskId]);
  let frontier = [fromTaskId];

  while (frontier.length) {
    const edges = await prisma.taskDependency.findMany({
      where: { taskId: { in: frontier } },
      select: { dependsOnId: true },
    });
    const next: number[] = [];
    for (const { dependsOnId } of edges) {
      if (dependsOnId === toTaskId) return true;
      if (!seen.has(dependsOnId)) {
        seen.add(dependsOnId);
        next.push(dependsOnId);
      }
    }
    frontier = next;
  }
  return false;
};

export const addDependencyService = async (
  projectId: number,
  rawTaskId: unknown,
  rawDependsOnId: unknown,
) => {
  const taskId = toPositiveInt(rawTaskId, "ID задачи");
  const dependsOnId = toPositiveInt(rawDependsOnId, "ID блокирующей задачи");

  if (taskId === dependsOnId)
    throw new Error("Задача не может зависеть от самой себя");

  await getTaskInProject(projectId, taskId);
  await getTaskInProject(projectId, dependsOnId);

  // A ждёт B, а B (через цепочку) уже ждёт A → цикл
  if (await dependsTransitively(dependsOnId, taskId)) {
    throw new Error("Получится цикл: эта задача уже (косвенно) ждёт текущую");
  }

  await prisma.taskDependency.upsert({
    where: { taskId_dependsOnId: { taskId, dependsOnId } },
    create: { taskId, dependsOnId },
    update: {},
  });

  await emitTaskUpdates(projectId, [taskId]);
  emitProjectEvent(projectId, "subtasks-updated", { taskId });
  emitProjectEvent(projectId, "subtasks-updated", { taskId: dependsOnId });
  return { success: true };
};

export const removeDependencyService = async (
  projectId: number,
  rawTaskId: unknown,
  rawDependsOnId: unknown,
) => {
  const taskId = toPositiveInt(rawTaskId, "ID задачи");
  const dependsOnId = toPositiveInt(rawDependsOnId, "ID блокирующей задачи");
  await getTaskInProject(projectId, taskId);

  await prisma.taskDependency.deleteMany({ where: { taskId, dependsOnId } });

  await emitTaskUpdates(projectId, [taskId]);
  emitProjectEvent(projectId, "subtasks-updated", { taskId });
  emitProjectEvent(projectId, "subtasks-updated", { taskId: dependsOnId });
  return { success: true };
};

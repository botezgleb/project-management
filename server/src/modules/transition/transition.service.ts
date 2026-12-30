import { prisma } from "../../common/prisma";
import { emitProjectEvent } from "../task/taskEvents";
import { toPositiveInt } from "../project/projectGuards";

const MAX_LABEL = 40;

export const getTransitionsService = (projectId: number) =>
  prisma.columnTransition.findMany({
    where: { projectId },
    select: { id: true, fromId: true, toId: true, label: true },
    orderBy: { id: "asc" },
  });

// клиенты всегда получают полный список: стрелок мало, зато нет рассинхрона
export const emitTransitions = async (projectId: number) =>
  emitProjectEvent(projectId, "transitions-changed", await getTransitionsService(projectId));

const parseLabel = (value: unknown) => {
  const label = String(value ?? "").trim();
  if (label.length > MAX_LABEL) throw new Error(`Подпись не длиннее ${MAX_LABEL} символов`);
  return label || null;
};

export const createTransitionService = async (
  projectId: number,
  input: { fromId?: unknown; toId?: unknown; label?: unknown },
) => {
  const fromId = toPositiveInt(input.fromId, "ID исходного этапа");
  const toId = toPositiveInt(input.toId, "ID целевого этапа");
  const label = parseLabel(input.label);
  if (fromId === toId) throw new Error("Нельзя соединить этап с самим собой");

  const found = await prisma.column.count({ where: { projectId, id: { in: [fromId, toId] } } });
  if (found !== 2) throw new Error("Этап не найден");

  const transition = await prisma.columnTransition.upsert({
    where: { fromId_toId: { fromId, toId } },
    create: { projectId, fromId, toId, label },
    update: {},
  });
  await emitTransitions(projectId);
  return transition;
};

export const updateTransitionService = async (projectId: number, rawId: unknown, rawLabel: unknown) => {
  const id = toPositiveInt(rawId, "ID стрелки");
  const { count } = await prisma.columnTransition.updateMany({
    where: { id, projectId },
    data: { label: parseLabel(rawLabel) },
  });
  if (!count) throw new Error("Стрелка не найдена");
  await emitTransitions(projectId);
  return { success: true };
};

export const deleteTransitionService = async (projectId: number, rawId: unknown) => {
  const id = toPositiveInt(rawId, "ID стрелки");
  await prisma.columnTransition.deleteMany({ where: { id, projectId } });
  await emitTransitions(projectId);
  return { success: true };
};

// если из этапа есть стрелки — задача ходит только по ним; если нет — свободно
export const assertTransitionAllowed = async (fromId: number, toId: number) => {
  const outgoing = await prisma.columnTransition.findMany({
    where: { fromId },
    select: { toId: true, to: { select: { name: true } } },
  });
  if (!outgoing.length || outgoing.some((t) => t.toId === toId)) return;

  const names = outgoing.map((t) => `«${t.to.name}»`).join(", ");
  throw new Error(`Процесс не разрешает такой переход. Из этого этапа можно в: ${names}`);
};

export const saveLayoutService = async (projectId: number, raw: unknown) => {
  if (!Array.isArray(raw) || !raw.length) throw new Error("Пустая раскладка");

  const layout = raw.map((item) => {
    const { id, x, y } = (item ?? {}) as { id?: unknown; x?: unknown; y?: unknown };
    if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error("Некорректные координаты");
    }
    return { id: toPositiveInt(id, "ID этапа"), x, y };
  });

  // updateMany + projectId: чужие и уже удалённые этапы просто не затрагиваются
  await prisma.$transaction(
    layout.map(({ id, x, y }) =>
      prisma.column.updateMany({ where: { id, projectId }, data: { x, y } }),
    ),
  );
  emitProjectEvent(projectId, "columns-layout", layout);
  return { success: true };
};

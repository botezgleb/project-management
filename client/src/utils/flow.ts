import { Graph, layout } from "@dagrejs/dagre";
import type { ColumnWithTasks } from "../types/column";
import type { StagePosition, Transition } from "../types/transition";

export interface Size {
  width: number;
  height: number;
}

export interface GraphNode extends Size {
  id: number;
}

export interface GraphLink {
  from: number;
  to: number;
}

export const STAGE_WIDTH = 320;

// у каждого этапа свой цвет, финальный всегда зелёный
export const stageColor = (column: { position: number; isDone?: boolean }) =>
  column.isDone ? "var(--success)" : `var(--line-${((column.position - 1) % 6) + 1})`;

// раскладка сверху вниз; стрелки «назад» dagre разворачивает сам
export const layoutTopDown = (nodes: GraphNode[], links: GraphLink[]): StagePosition[] => {
  const graph = new Graph();
  graph.setGraph({ rankdir: "TB", nodesep: 70, ranksep: 90 });
  graph.setDefaultEdgeLabel(() => ({}));

  const ids = new Set(nodes.map((n) => n.id));
  nodes.forEach((n) => graph.setNode(String(n.id), { width: n.width, height: n.height }));
  links.forEach(({ from, to }) => {
    if (ids.has(from) && ids.has(to)) graph.setEdge(String(from), String(to));
  });
  layout(graph);

  return nodes.map((n) => {
    const { x, y } = graph.node(String(n.id));
    return { id: n.id, x: Math.round(x - n.width / 2), y: Math.round(y - n.height / 2) };
  });
};

export const layoutStages = (nodes: GraphNode[], transitions: Transition[]) => {
  const links = transitions.length
    ? transitions.map((t) => ({ from: t.fromId, to: t.toId }))
    : // связей ещё нет — просто столбик в порядке этапов
      nodes.slice(1).map((n, i) => ({ from: nodes[i].id, to: n.id }));
  return layoutTopDown(nodes, links);
};

export const estimateStageSize = (column: ColumnWithTasks): Size => ({
  width: STAGE_WIDTH,
  height: Math.min(500, 112 + Math.max(1, column.tasks.length) * 62),
});

// сохранённые координаты + место для этапов, у которых их ещё нет
export const resolvePositions = (columns: ColumnWithTasks[], transitions: Transition[]) => {
  const saved: StagePosition[] = [];
  const missing: ColumnWithTasks[] = [];
  columns.forEach((c) => {
    if (typeof c.x === "number" && typeof c.y === "number") saved.push({ id: c.id, x: c.x, y: c.y });
    else missing.push(c);
  });

  if (!saved.length) {
    return layoutStages(
      columns.map((c) => ({ id: c.id, ...estimateStageSize(c) })),
      transitions,
    );
  }

  const byId = new Map(columns.map((c) => [c.id, c]));
  let bottom = -Infinity;
  let x = 0;
  saved.forEach((p) => {
    const end = p.y + estimateStageSize(byId.get(p.id)!).height;
    if (end > bottom) {
      bottom = end;
      x = p.x;
    }
  });
  missing.forEach((c) => {
    const y = bottom + 90;
    saved.push({ id: c.id, x, y });
    bottom = y + estimateStageSize(c).height;
  });
  return saved;
};

// сдвигает этапы вниз, чтобы они не перекрывались; skip — те, что сейчас тащат
export const pushApart = (
  positions: StagePosition[],
  sizes: Record<string, Size>,
  skip: string[] = [],
  gap = 56,
) => {
  const placed: StagePosition[] = [];
  [...positions]
    .sort((a, b) => a.y - b.y)
    .forEach((p) => {
      if (skip.includes(String(p.id))) return;
      const above = placed.filter((q) => Math.abs(q.x - p.x) < STAGE_WIDTH);
      const y = Math.max(p.y, ...above.map((q) => q.y + (sizes[q.id]?.height ?? 0) + gap));
      placed.push({ ...p, y });
    });
  return [...placed, ...positions.filter((p) => skip.includes(String(p.id)))];
};

// из этапа без стрелок можно перейти куда угодно (то же правило на сервере)
export const canMove = (transitions: Transition[], fromId: number, toId: number) => {
  if (fromId === toId) return true;
  const outgoing = transitions.filter((t) => t.fromId === fromId);
  return !outgoing.length || outgoing.some((t) => t.toId === toId);
};

// самая длинная цепочка: links — рёбра «блокер → зависимая» без циклов
export const longestChain = (links: GraphLink[]): number[] => {
  const next = new Map<number, number[]>();
  links.forEach(({ from, to }) => next.set(from, [...(next.get(from) ?? []), to]));

  const memo = new Map<number, number[]>();
  const visit = (id: number): number[] => {
    const known = memo.get(id);
    if (known) return known;
    let best: number[] = [];
    for (const child of next.get(id) ?? []) {
      const chain = visit(child);
      if (chain.length > best.length) best = chain;
    }
    const result = [id, ...best];
    memo.set(id, result);
    return result;
  };

  return [...next.keys()].map(visit).reduce<number[]>((a, b) => (b.length > a.length ? b : a), []);
};

// стрелку можно бросить в любое место карточки, а не только в точку-коннектор
export const nodeIdUnderPointer = (event: MouseEvent | TouchEvent) => {
  const point = "changedTouches" in event ? event.changedTouches[0] : event;
  const id = document
    .elementFromPoint(point.clientX, point.clientY)
    ?.closest(".react-flow__node")
    ?.getAttribute("data-id");
  return id ? Number(id) : null;
};

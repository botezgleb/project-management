import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Node,
  type NodeProps,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/style.css";
import { toast } from "sonner";
import { FlowEdge, type FlowEdgeType } from "../components/FlowEdge";
import { ProjectTabs } from "@/features/projects/ProjectTabs";
import { CheckIcon, LockIcon } from "@/shared/ui/Icons";
import { useProjectRoom } from "@/features/projects/useProjectRoom";
import { getBoardApi } from "../api/board.api";
import { getOneProjectApi } from "@/features/projects/projects.api";
import { addDependencyApi, removeDependencyApi } from "../api/dependencies.api";
import { socket } from "@/shared/api/socket";
import type { ColumnWithTasks } from "../types/column";
import type { Task } from "../types/task";
import { layoutTopDown, longestChain, nodeIdUnderPointer, type Size } from "../model/flow";
import { getErrorMessage } from "@/shared/utils/user";
import "../components/Board.css";
import "../components/Flow.css";

type TaskNodeType = Node<{ task: Task; stage: string; critical: boolean }, "task">;

const WIDTH = 240;
const HEIGHT = 84;
const GRID_COLUMNS = 4;

const TaskNode = ({ data: { task, stage, critical } }: NodeProps<TaskNodeType>) => {
  const state = task.completed ? "is-done" : task.isBlocked ? "is-waiting" : "is-ready";
  return (
    <div className={`dep-node ${state} ${critical ? "is-critical" : ""}`}>
      <Handle type="target" position={Position.Top} />
      <strong>{task.title}</strong>
      <span className="dep-node-meta">
        {task.completed ? <CheckIcon /> : task.isBlocked ? <LockIcon /> : null}
        {task.completed ? "Выполнена" : task.isBlocked ? "Ждёт" : "Можно делать"} · {stage}
      </span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

const nodeTypes = { task: TaskNode };
const edgeTypes = { flow: FlowEdge };

const EVENTS = [
  "tasks-updated",
  "tasks-reordered",
  "task-created",
  "task-deleted",
  "column-updated",
  "column-deleted",
];

export const ProjectDependencies = () => {
  const projectId = Number(useParams().projectId);
  const navigate = useNavigate();
  const [columns, setColumns] = useState<ColumnWithTasks[] | null>(null);
  const [projectName, setProjectName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [activeEdge, setActiveEdge] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, Size>>({});

  useProjectRoom(projectId);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const load = () =>
      getBoardApi(projectId)
        .then((data) => !cancelled && setColumns(data))
        .catch((err) => !cancelled && setError(getErrorMessage(err, "Не удалось загрузить задачи")));
    // одно действие порождает несколько событий — перезагружаем один раз
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(load, 150);
    };

    load();
    getOneProjectApi(projectId)
      .then((p) => !cancelled && setProjectName(p.name ?? ""))
      .catch(console.error);
    EVENTS.forEach((e) => socket.on(e, refresh));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      EVENTS.forEach((e) => socket.off(e, refresh));
    };
  }, [projectId]);

  const graph = useMemo(() => {
    const tasks = (columns ?? []).flatMap((c) => c.tasks.map((task) => ({ task, stage: c.name })));
    const links = tasks.flatMap(({ task }) =>
      task.blockedBy.map((b) => ({ from: b.id, to: task.id })),
    );
    const open = new Set(tasks.filter(({ task }) => !task.completed).map(({ task }) => task.id));
    const chain = longestChain(links.filter((l) => open.has(l.from) && open.has(l.to)));

    const linkedIds = new Set(links.flatMap((l) => [l.from, l.to]));
    const placed = layoutTopDown(
      tasks
        .filter(({ task }) => linkedIds.has(task.id))
        .map(({ task }) => ({ id: task.id, width: WIDTH, height: HEIGHT })),
      links,
    );
    // задачи без связей — сеткой под графом
    const bottom = placed.length ? Math.max(...placed.map((p) => p.y)) + HEIGHT + 90 : 0;
    tasks
      .filter(({ task }) => !linkedIds.has(task.id))
      .forEach(({ task }, i) =>
        placed.push({
          id: task.id,
          x: (i % GRID_COLUMNS) * (WIDTH + 30),
          y: bottom + Math.floor(i / GRID_COLUMNS) * (HEIGHT + 40),
        }),
      );

    return { tasks, links, chain, positions: new Map(placed.map((p) => [p.id, p])) };
  }, [columns]);

  const nodes = useMemo<TaskNodeType[]>(
    () =>
      graph.tasks.map(({ task, stage }) => {
        const { x, y } = graph.positions.get(task.id)!;
        return {
          id: String(task.id),
          type: "task",
          position: { x, y },
          data: { task, stage, critical: graph.chain.includes(task.id) },
          measured: sizes[task.id],
        };
      }),
    [graph, sizes],
  );

  const edges = useMemo<FlowEdgeType[]>(
    () =>
      graph.links.map(({ from, to }) => {
        const id = `${from}-${to}`;
        const step = graph.chain.indexOf(from);
        const critical = step >= 0 && graph.chain[step + 1] === to;
        const color =
          activeEdge === id ? "var(--accent)" : critical ? "var(--danger)" : "var(--border-strong)";
        return {
          id,
          type: "flow",
          source: String(from),
          target: String(to),
          markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18, markerUnits: "userSpaceOnUse" },
          style: { stroke: color, strokeWidth: critical ? 2.5 : 2 },
          data: {
            active: activeEdge === id,
            onRemove: () => {
              setActiveEdge(null);
              removeDependencyApi(projectId, to, from).catch((err) =>
                toast.error(getErrorMessage(err, "Не удалось удалить зависимость")),
              );
            },
          },
        };
      }),
    [graph, activeEdge, projectId],
  );

  const handleNodesChange: OnNodesChange<TaskNodeType> = useCallback((changes) => {
    for (const change of changes) {
      if (change.type === "dimensions" && change.dimensions) {
        const { id, dimensions } = change;
        setSizes((prev) => ({ ...prev, [id]: dimensions }));
      }
    }
  }, []);

  const connect = (blockerId: number, taskId: number) => {
    if (blockerId === taskId) return;
    addDependencyApi(projectId, taskId, blockerId).catch((err) =>
      toast.error(getErrorMessage(err, "Не удалось добавить зависимость")),
    );
  };

  const chainTitles = graph.chain.map(
    (id) => graph.tasks.find(({ task }) => task.id === id)?.task.title,
  );

  return (
    <div className="board page">
      <div className="board-header page-header">
        <div>
          <h1 className="page-title">{projectName || "Зависимости"}</h1>
          <p className="page-subtitle">Какие задачи ждут друг друга</p>
        </div>
      </div>
      <div className="board-toolbar">
        <ProjectTabs projectId={projectId} />
      </div>
      {error && <div className="alert board-alert">{error}</div>}

      {columns && graph.tasks.length === 0 && (
        <p className="page-subtitle">В проекте пока нет задач — добавьте их на доске.</p>
      )}

      {graph.tasks.length > 0 && (
        <>
          <p className="dep-summary">
            {graph.chain.length > 1 ? (
              <>
                <b>Самая длинная цепочка ({graph.chain.length}):</b> {chainTitles.join(" → ")}
              </>
            ) : (
              "Потяните точку под задачей к той, которая должна её дождаться."
            )}
          </p>
          <div className="flow-wrap">
            <ReactFlow
              className="flow-canvas"
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={handleNodesChange}
              onNodeClick={(_, node) => navigate(`/projects/${projectId}?task=${node.id}`)}
              onConnect={({ source, target }) => connect(Number(source), Number(target))}
              onConnectEnd={(event, state) => {
                if (state.isValid || !state.fromNode) return;
                const from = Number(state.fromNode.id);
                const to = nodeIdUnderPointer(event);
                if (!to) return;
                if (state.fromHandle?.type === "target") connect(to, from);
                else connect(from, to);
              }}
              onEdgeClick={(_, edge) => setActiveEdge(edge.id)}
              onPaneClick={() => setActiveEdge(null)}
              deleteKeyCode={null}
              nodesDraggable={false}
              nodesFocusable={false}
              edgesFocusable={false}
              panOnScroll
              minZoom={0.2}
              fitView
              fitViewOptions={{ maxZoom: 1, padding: "48px" }}
            >
              <Background gap={20} size={1.5} color="var(--grid)" />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        </>
      )}
    </div>
  );
};

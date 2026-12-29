import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type NodeProps,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/style.css";
import ColumnComponent, { type ColumnHandlers } from "./Column";
import { FlowEdge, type FlowEdgeType } from "./FlowEdge";
import { FlowIcon } from "../ui/Icons";
import { useDragAutoPan } from "../../hooks/useDragAutoPan";
import {
  STAGE_WIDTH,
  estimateStageSize,
  layoutStages,
  nodeIdUnderPointer,
  pushApart,
  resolvePositions,
  stageColor,
  type Size,
} from "../../utils/flow";
import type { ColumnWithTasks } from "../../types/column";
import type { StagePosition, Transition } from "../../types/transition";
import "../../css/Flow.css";

type StageNodeType = Node<{ column: ColumnWithTasks; handlers: ColumnHandlers }, "stage">;

const SIDES = [
  ["left", Position.Left],
  ["right", Position.Right],
] as const;

const StageNode = ({ data }: NodeProps<StageNodeType>) => (
  <>
    <Handle id="in" type="target" position={Position.Top} />
    {/* боковые точки — для стрелок назад и вбок */}
    {SIDES.map(([side, position]) => (
      <Fragment key={side}>
        <Handle id={`${side}-in`} className="flow-side" type="target" position={position} style={{ top: 28 }} isConnectable={false} />
        <Handle id={`${side}-out`} className="flow-side" type="source" position={position} style={{ top: "70%" }} isConnectable={false} />
      </Fragment>
    ))}
    <ColumnComponent column={data.column} {...data.handlers} />
    <Handle id="out" type="source" position={Position.Bottom} title="Потяните к другому этапу" />
  </>
);

const nodeTypes = { stage: StageNode };
const edgeTypes = { flow: FlowEdge };

interface Props {
  columns: ColumnWithTasks[];
  transitions: Transition[];
  handlers: ColumnHandlers;
  onConnect: (fromId: number, toId: number) => void;
  onRename: (id: number, label: string) => void;
  onRemove: (id: number) => void;
  onLayout: (positions: StagePosition[]) => void;
  // холст сдвинулся во время перетаскивания задачи
  onPan?: () => void;
  // фрагмент страницы: схема видна целиком, колесо прокручивает страницу
  embedded?: boolean;
  children?: ReactNode;
}

const noop = () => {};
// по бокам запас под стрелки возврата
const EMBEDDED_FIT = { padding: { x: "48px", y: "24px" }, maxZoom: 1 } as const;

const Canvas = ({
  columns,
  transitions,
  handlers,
  onConnect,
  onRename,
  onRemove,
  onLayout,
  onPan = noop,
  embedded = false,
  children,
}: Props) => {
  const { getViewport, setViewport, fitView } = useReactFlow();
  const wrapRef = useRef<HTMLDivElement>(null);
  useDragAutoPan(wrapRef, onPan, !embedded);

  // страница сменила ширину — вписываем схему заново
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!embedded || !wrap) return;
    let width = wrap.clientWidth;
    const observer = new ResizeObserver(() => {
      if (wrap.clientWidth === width) return;
      width = wrap.clientWidth;
      fitView(EMBEDDED_FIT);
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [embedded, fitView]);

  const [sizes, setSizes] = useState<Record<string, Size>>({});
  // координаты этапа, пока его тащат
  const [dragged, setDragged] = useState<Record<string, { x: number; y: number }>>({});
  const [activeEdge, setActiveEdge] = useState<number | null>(null);

  const positions = useMemo(() => {
    const resolved = resolvePositions(columns, transitions);
    // холст здесь не подвинуть, поэтому выросший этап сам отодвигает нижние
    const placed = embedded ? pushApart(resolved, sizes, Object.keys(dragged)) : resolved;
    return new Map(placed.map((p) => [p.id, p]));
  }, [columns, transitions, embedded, sizes, dragged]);

  // часть схемы ушла за край — снова показываем её целиком
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!embedded || !wrap || Object.keys(dragged).length) return;
    const { x, y, zoom } = getViewport();
    const hidden = [...positions.values()].some((p) => {
      const size = sizes[p.id];
      if (!size) return false;
      const left = p.x * zoom + x;
      const top = p.y * zoom + y;
      return (
        left < 0 ||
        top < 0 ||
        left + size.width * zoom > wrap.clientWidth ||
        top + size.height * zoom > wrap.clientHeight - 8
      );
    });
    if (hidden) fitView({ ...EMBEDDED_FIT, duration: 250 });
  }, [embedded, positions, sizes, dragged, getViewport, fitView]);

  const nodes = useMemo<StageNodeType[]>(
    () =>
      columns.map((column) => {
        const id = String(column.id);
        const { x, y } = dragged[id] ?? positions.get(column.id)!;
        return {
          id,
          type: "stage",
          position: { x, y },
          data: { column, handlers },
          dragHandle: ".column-header",
          dragging: id in dragged,
          measured: sizes[id],
          style: { "--line": stageColor(column) } as CSSProperties,
        };
      }),
    [columns, positions, dragged, sizes, handlers],
  );

  const edges = useMemo<FlowEdgeType[]>(() => {
    const at = new Map(nodes.map((n) => [n.id, n]));
    const center = nodes.reduce((sum, n) => sum + n.position.x, 0) / nodes.length;
    return transitions.flatMap((t) => {
      const source = at.get(String(t.fromId));
      const target = at.get(String(t.toId));
      if (!source || !target) return [];

      const down = target.position.y > source.position.y + (source.measured?.height ?? 160) / 2;
      // возврат огибает схему снаружи — с той стороны, куда вынесен крайний из двух этапов
      const offsets = [source, target].map((n) => n.position.x - center);
      const outer = Math.abs(offsets[0]) > Math.abs(offsets[1]) ? offsets[0] : offsets[1];
      const side = outer < -10 ? "left" : "right";
      const active = activeEdge === t.id;
      const color = active ? "var(--accent)" : stageColor(source.data.column);
      return {
        id: String(t.id),
        type: "flow" as const,
        source: source.id,
        target: target.id,
        sourceHandle: down ? "out" : `${side}-out`,
        targetHandle: down ? "in" : `${side}-in`,
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 20, height: 20, markerUnits: "userSpaceOnUse" },
        style: { stroke: color, strokeWidth: 2.5, strokeDasharray: down ? undefined : "6 5" },
        data: {
          label: t.label,
          active,
          onRemove: () => onRemove(t.id),
          onRename: (label: string) => {
            setActiveEdge(null);
            if (label !== (t.label ?? "")) onRename(t.id, label);
          },
        },
      };
    });
  }, [nodes, transitions, activeEdge, onRemove, onRename]);

  const handleNodesChange: OnNodesChange<StageNodeType> = useCallback((changes) => {
    for (const change of changes) {
      if (change.type === "dimensions" && change.dimensions) {
        const { id, dimensions } = change;
        setSizes((prev) => ({ ...prev, [id]: dimensions }));
      } else if (change.type === "position" && change.dragging && change.position) {
        const { id, position } = change;
        setDragged((prev) => ({ ...prev, [id]: position }));
      }
    }
  }, []);

  const handleDragStop = (_: unknown, node: StageNodeType) => {
    setDragged({});
    const moved = { id: Number(node.id), x: node.position.x, y: node.position.y };
    // пока раскладка автоматическая, фиксируем её целиком, иначе соседи «поедут»
    const complete = columns.every((c) => typeof c.x === "number" && typeof c.y === "number");
    onLayout(
      complete
        ? [moved]
        : columns.map((c) => (c.id === moved.id ? moved : positions.get(c.id)!)),
    );
  };

  // показываем начало процесса в читаемом масштабе, а не ужимаем всю схему в экран;
  // целиком её покажет кнопка «вписать» и мини-карта
  const showStart = (layout: StagePosition[], duration = 0) => {
    const wrap = wrapRef.current;
    if (!wrap || !layout.length) return;
    const left = Math.min(...layout.map((p) => p.x));
    const right = Math.max(...layout.map((p) => p.x)) + STAGE_WIDTH;
    const top = Math.min(...layout.map((p) => p.y));
    const zoom = Math.min(1, Math.max(0.7, (wrap.clientWidth - 160) / (right - left)));
    setViewport(
      { x: wrap.clientWidth / 2 - ((left + right) / 2) * zoom, y: 76 - top * zoom, zoom },
      { duration },
    );
  };

  const align = () => {
    const layout = layoutStages(
      columns.map((c) => ({ id: c.id, ...(sizes[c.id] ?? estimateStageSize(c)) })),
      transitions,
    );
    onLayout(layout);
    showStart(layout, 400);
  };

  return (
    <ReactFlow
      ref={wrapRef}
      className="flow-canvas"
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={handleNodesChange}
      onNodeDragStop={handleDragStop}
      onConnect={({ source, target }) => {
        if (source !== target) onConnect(Number(source), Number(target));
      }}
      onConnectEnd={(event, state) => {
        if (state.isValid || !state.fromNode) return;
        const from = Number(state.fromNode.id);
        const to = nodeIdUnderPointer(event);
        if (!to || to === from) return;
        if (state.fromHandle?.type === "target") onConnect(to, from);
        else onConnect(from, to);
      }}
      onEdgeClick={(_, edge) => setActiveEdge(Number(edge.id))}
      onPaneClick={() => setActiveEdge(null)}
      deleteKeyCode={null}
      nodesFocusable={false}
      edgesFocusable={false}
      zoomOnDoubleClick={false}
      panOnScroll={!embedded}
      panOnDrag={!embedded}
      zoomOnScroll={!embedded}
      zoomOnPinch={!embedded}
      preventScrolling={!embedded}
      autoPanOnNodeDrag={!embedded}
      autoPanOnConnect={!embedded}
      fitView={embedded}
      fitViewOptions={EMBEDDED_FIT}
      minZoom={0.2}
      maxZoom={1.5}
      onInit={() => {
        if (!embedded) showStart([...positions.values()]);
      }}
    >
      <Background gap={20} size={1.5} color="var(--grid)" />
      {embedded ? (
        children
      ) : (
        <>
          <Controls showInteractive={false} fitViewOptions={{ maxZoom: 1, padding: "48px" }} />
          <MiniMap pannable zoomable nodeBorderRadius={14} nodeColor={(node: StageNodeType) => stageColor(node.data.column)} />
          <Panel position="top-left" className="flow-panel">
            {children}
            <button type="button" className="btn btn-sm" onClick={align} disabled={!columns.length}>
              <FlowIcon width={16} height={16} /> Выровнять
            </button>
          </Panel>
          <Panel position="top-right" className="flow-hint">
            Тяните точку под этапом, чтобы провести стрелку. Клик по стрелке — подпись и удаление.
          </Panel>
        </>
      )}
    </ReactFlow>
  );
};

export const ProcessCanvas = (props: Props) => (
  <ReactFlowProvider>
    <Canvas {...props} />
  </ReactFlowProvider>
);

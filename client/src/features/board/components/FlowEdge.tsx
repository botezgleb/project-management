import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import { TrashIcon } from "@/shared/ui/Icons";

export type FlowEdgeType = Edge<
  {
    label?: string | null;
    active: boolean;
    onRemove: () => void;
    // нет — подпись не редактируется
    onRename?: (label: string) => void;
  },
  "flow"
>;

export const FlowEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  data,
}: EdgeProps<FlowEdgeType>) => {
  const ends = { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition };
  // вниз — плавная кривая, возврат обходит этапы сбоку
  const [path, labelX, labelY] =
    sourcePosition === Position.Bottom
      ? getBezierPath(ends)
      : getSmoothStepPath({ ...ends, borderRadius: 28, offset: 36 });
  if (!data) return null;

  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} style={style} interactionWidth={24} />
      {(data.active || data.label) && (
        <EdgeLabelRenderer>
          <div
            className={`flow-edge-label nodrag nopan ${data.active ? "is-active" : ""}`}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {data.active && data.onRename ? (
              <input
                defaultValue={data.label ?? ""}
                placeholder="Подпись"
                aria-label="Подпись стрелки"
                maxLength={40}
                autoFocus
                onBlur={(e) => data.onRename?.(e.target.value.trim())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
            ) : (
              data.label && <span>{data.label}</span>
            )}
            {data.active && (
              <button
                type="button"
                className="icon-btn danger"
                title="Удалить стрелку"
                // не даём полю потерять фокус и сохранить подпись перед удалением
                onMouseDown={(e) => e.preventDefault()}
                onClick={data.onRemove}
              >
                <TrashIcon />
              </button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

import { useEffect, useRef, type RefObject } from "react";
import { useDndMonitor } from "@dnd-kit/core";
import { useReactFlow } from "@xyflow/react";

const EDGE = 60;
const MAX_STEP = 14;

// насколько глубоко указатель зашёл в полосу у края: от -1 до 1
const pull = (value: number, start: number, end: number) => {
  if (value < start + EDGE) return Math.min(1, (start + EDGE - value) / EDGE);
  if (value > end - EDGE) return -Math.min(1, (value - end + EDGE) / EDGE);
  return 0;
};

/** Двигает холст, когда задачу подносят к его краю: так достаются этапы за экраном. */
export const useDragAutoPan = (
  wrapRef: RefObject<HTMLElement | null>,
  onPan: () => void,
  enabled = true,
) => {
  const { getViewport, setViewport } = useReactFlow();
  const stopRef = useRef<(() => void) | null>(null);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
  };

  const start = () => {
    stop();
    if (!enabled) return;
    let point: { x: number; y: number } | null = null;
    let frame = 0;

    const track = (event: MouseEvent | TouchEvent) => {
      const source = "touches" in event ? event.touches[0] : event;
      if (source) point = { x: source.clientX, y: source.clientY };
    };

    const step = () => {
      frame = requestAnimationFrame(step);
      const rect = wrapRef.current?.getBoundingClientRect();
      if (!point || !rect) return;
      const dx = pull(point.x, rect.left, rect.right) * MAX_STEP;
      // холст может уходить под нижний край окна
      const dy = pull(point.y, rect.top, Math.min(rect.bottom, window.innerHeight)) * MAX_STEP;
      if (!dx && !dy) return;
      const { x, y, zoom } = getViewport();
      setViewport({ x: x + dx, y: y + dy, zoom });
      onPan();
    };

    window.addEventListener("mousemove", track);
    window.addEventListener("touchmove", track, { passive: true });
    frame = requestAnimationFrame(step);

    stopRef.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", track);
      window.removeEventListener("touchmove", track);
    };
  };

  useDndMonitor({ onDragStart: start, onDragEnd: stop, onDragCancel: stop });
  useEffect(() => () => stopRef.current?.(), []);
};

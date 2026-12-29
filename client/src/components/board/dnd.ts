import {
  MouseSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DropAnimation,
} from "@dnd-kit/core";

// плавный «раздвиг» соседних карточек, пока тащим
export const SORT_TRANSITION = {
  duration: 320,
  easing: "cubic-bezier(0.25, 1, 0.5, 1)",
};

const DROP_DURATION = 360;

// приземление с лёгкой пружиной: оверлей летит в слот,
// а внутренний элемент одновременно «опускается» (scale/rotate → 0)
export const dropAnimation: DropAnimation = {
  duration: DROP_DURATION,
  easing: "cubic-bezier(0.32, 1.25, 0.6, 1)",
  sideEffects: (params) => {
    const cleanup = defaultDropAnimationSideEffects({
      styles: { active: { opacity: "0" } },
    })(params);

    const inner = params.dragOverlay.node.firstElementChild;
    inner?.classList.add("is-dropping");

    return () => {
      inner?.classList.remove("is-dropping");
      cleanup?.();
    };
  },
};

// мышь — сразу после сдвига на пару пикселей (клик остаётся кликом),
// тач — после короткого удержания, чтобы не мешать скроллу
export const useBoardSensors = (distance = 6) =>
  useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
  );

// над чужим этапом цель — сам этап, внутри своего — соседняя карточка.
// Холст может ехать под курсором, поэтому положение этапов берём из DOM,
// а не из замеров, которые dnd-kit сделал в начале перетаскивания
export const detectCollisions: CollisionDetection = (args) => {
  const pointer = args.pointerCoordinates;
  if (!pointer) return [];
  const { x, y } = pointer;

  const stage = args.droppableContainers.find((c) => {
    const rect = c.data.current?.type === "column" && c.node.current?.getBoundingClientRect();
    return rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  });
  if (!stage) return [];

  const columnId = stage.data.current?.columnId;
  if (args.active.data.current?.columnId !== columnId) return [{ id: stage.id }];

  // меряем от курсора: летящая карточка не масштабируется вместе с холстом
  const measured = args.droppableRects.get(stage.id);
  const live = stage.node.current!.getBoundingClientRect();
  const left = x - (measured ? live.left - measured.left : 0);
  const top = y - (measured ? live.top - measured.top : 0);
  return closestCenter({
    ...args,
    collisionRect: { left, right: left, top, bottom: top, width: 0, height: 0 },
    droppableContainers: args.droppableContainers.filter(
      (c) => c.data.current?.type === "task" && c.data.current.columnId === columnId,
    ),
  });
};

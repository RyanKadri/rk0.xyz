import { RefObject, useEffect, useRef } from "react";
import { capturePointer } from "./capture-pointer";
import { Orbit } from "./orbit";

const DEGREES_PER_PIXEL = 0.3;
const WHEEL_SPEED = 0.0015;
/** Pinching a trackpad arrives as a wheel event with small numbers and the control key held */
const TRACKPAD_PINCH_SPEED = 0.01;
const PIXELS_PER_LINE = 16;
/** Keeps a single notch of an enthusiastic mouse wheel from crossing the whole room */
const MAX_WHEEL_STEP = 150;

/**
 * Turns drags, pinches and scrolling anywhere on the element (except its buttons) into camera movement.
 * `onMove` gets the change since the last call.
 */
export function useCameraGestures(
  elementRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  onMove: (change: Orbit) => void,
) {
  const onMoveRef = useRef(onMove);
  useEffect(() => {
    onMoveRef.current = onMove;
  });

  useEffect(() => {
    const element = elementRef.current;
    if (!enabled || !element) return;

    // Fingers (or mice) that are moving the camera. Thumbs that are holding down keys don't count
    const pointers = new Map<number, { x: number; y: number }>();

    /** The middle of the first two fingers, and how far apart they are */
    const measure = () => {
      const [first, second = first] = [...pointers.values()];
      return {
        x: (first.x + second.x) / 2,
        y: (first.y + second.y) / 2,
        spread: Math.hypot(first.x - second.x, first.y - second.y),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("button")) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      capturePointer(element, e.pointerId);
      element.classList.add("dragging");
    };
    const onPointerMove = (e: PointerEvent) => {
      const pointer = pointers.get(e.pointerId);
      if (!pointer) return;
      const before = measure();
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      const after = measure();
      if (before.x === after.x && before.y === after.y && before.spread === after.spread) return;
      onMoveRef.current({
        yaw: (after.x - before.x) * DEGREES_PER_PIXEL,
        pitch: (before.y - after.y) * DEGREES_PER_PIXEL,
        zoom: before.spread > 0 && after.spread > 0 ? before.spread / after.spread : 1,
      });
    };
    const onPointerEnd = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) element.classList.remove("dragging");
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const pixels = e.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? e.deltaY : e.deltaY * PIXELS_PER_LINE;
      const step = Math.min(MAX_WHEEL_STEP, Math.max(-MAX_WHEEL_STEP, pixels));
      if (step === 0) return;
      const zoom = Math.exp(step * (e.ctrlKey ? TRACKPAD_PINCH_SPEED : WHEEL_SPEED));
      onMoveRef.current({ yaw: 0, pitch: 0, zoom });
    };

    element.addEventListener("pointerdown", onPointerDown);
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerEnd);
    element.addEventListener("pointercancel", onPointerEnd);
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerEnd);
      element.removeEventListener("pointercancel", onPointerEnd);
      element.removeEventListener("wheel", onWheel);
      element.classList.remove("dragging");
    };
  }, [elementRef, enabled]);
}

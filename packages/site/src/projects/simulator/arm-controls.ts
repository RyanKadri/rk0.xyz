import { Viewport } from "./camera";
import { DeskPosition, PERSON_Z, RIGHT_SHOULDER, mousePadCenter, mousePadSize } from "./layout";

export type Control = "shoulderLeft" | "shoulderRight" | "elbowOut" | "elbowIn" | "click";

export const controlKeys: Record<string, Control> = {
  q: "shoulderLeft",
  w: "shoulderRight",
  o: "elbowOut",
  p: "elbowIn",
  " ": "click",
};

/** cm/s². Low enough that tapping a key only nudges the mouse */
const ACCELERATION = 22;
const MAX_SPEED = 14;
/** How quickly the arm coasts to a stop (1/s) */
const FRICTION = 14;

export interface ArmState {
  mouse: DeskPosition;
  /** Speed of the hand around the shoulder (positive is to the right) */
  swing: number;
  /** Speed of the hand away from the shoulder */
  extend: number;
  /** -1 or 1 while the mouse is being shoved against the top or bottom of the pad */
  push: -1 | 0 | 1;
}

export const restingArm: ArmState = { mouse: mousePadCenter, swing: 0, extend: 0, push: 0 };

/** What the arm swings around, seen from above */
const pivot: DeskPosition = { x: RIGHT_SHOULDER[0], z: PERSON_Z + RIGHT_SHOULDER[2] };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function accelerate(speed: number, direction: number, seconds: number) {
  return direction === 0
    ? speed * Math.exp(-FRICTION * seconds)
    : clamp(speed + direction * ACCELERATION * seconds, -MAX_SPEED, MAX_SPEED);
}

/**
 * The keys move joints, not the mouse. Swinging the shoulder drags the mouse along an arc and bending the elbow moves
 * it toward or away from the shoulder, so going in a straight line takes some coordination.
 */
export function moveArm(arm: ArmState, held: ReadonlySet<Control>, seconds: number, viewport: Viewport): ArmState {
  const direction = (positive: Control, negative: Control) => Number(held.has(positive)) - Number(held.has(negative));
  const swing = accelerate(arm.swing, direction("shoulderRight", "shoulderLeft"), seconds);
  const extend = accelerate(arm.extend, direction("elbowOut", "elbowIn"), seconds);

  const fromShoulder = { x: arm.mouse.x - pivot.x, z: arm.mouse.z - pivot.z };
  const reach = Math.hypot(fromShoulder.x, fromShoulder.z);
  const outward = { x: fromShoulder.x / reach, z: fromShoulder.z / reach };
  const x = arm.mouse.x + (outward.x * extend - outward.z * swing) * seconds;
  const z = arm.mouse.z + (outward.z * extend + outward.x * swing) * seconds;

  const pad = mousePadSize(viewport);
  const top = mousePadCenter.z - pad.depth / 2;
  const bottom = mousePadCenter.z + pad.depth / 2;
  const mouse = {
    x: clamp(x, mousePadCenter.x - pad.width / 2, mousePadCenter.x + pad.width / 2),
    z: clamp(z, top, bottom),
  };
  return {
    mouse,
    swing: mouse.x === x ? swing : 0,
    extend: mouse.z === z ? extend : 0,
    push: z < top && held.has("elbowOut") ? -1 : z > bottom && held.has("elbowIn") ? 1 : 0,
  };
}

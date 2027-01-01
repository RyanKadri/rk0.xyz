import { Viewport } from "./camera";
import { Vec3 } from "./geometry";

/** Gap between the bottom of the screen and the desk */
const MONITOR_STAND = 11;

export const DESK_HEIGHT = 73;
export const PERSON_Z = 76;
/** The right shoulder, relative to the person */
export const RIGHT_SHOULDER: Vec3 = [22, -94.5, -10.5];

/** Distance from the center of the screen down to the desk */
export const deskDrop = (viewport: Viewport) => viewport.screenHeight / 2 + MONITOR_STAND;

/** What the camera centers on once it has pulled back */
export const sceneCenter = (viewport: Viewport): Vec3 => [0, deskDrop(viewport) + 3, 45];

/** A position on the desk, seen from above */
export interface DeskPosition {
  x: number;
  z: number;
}

/** The biggest area the right hand can comfortably cover */
const MAX_PAD_WIDTH = 22;
const MAX_PAD_DEPTH = 12;
export const mousePadCenter: DeskPosition = { x: 30, z: 32 };

/** How far the mouse can travel. Has the same shape as the screen, so every spot on the pad is a spot on the screen */
export function mousePadSize({ screenWidth, screenHeight }: Viewport) {
  const scale = Math.min(MAX_PAD_WIDTH / screenWidth, MAX_PAD_DEPTH / screenHeight);
  return { width: screenWidth * scale, depth: screenHeight * scale };
}

/** Where the cursor is on the screen, as fractions of its width and height */
export function cursorPosition(mouse: DeskPosition, viewport: Viewport) {
  const pad = mousePadSize(viewport);
  return {
    x: (mouse.x - mousePadCenter.x) / pad.width + 0.5,
    y: (mouse.z - mousePadCenter.z) / pad.depth + 0.5,
  };
}

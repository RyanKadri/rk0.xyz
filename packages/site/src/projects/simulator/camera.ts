import { Vec3 } from "./geometry";

/** The monitor keeps the browser window's aspect ratio, but always has the area of a ~24" display */
const SCREEN_SIZE = 42;

/** Distance (cm) from the camera to the screen when the screen exactly fills the window */
const START_DISTANCE = 45;

/** How much of the room (cm) has to be visible once the camera has pulled back */
const VISIBLE_WIDTH = 175;
const VISIBLE_HEIGHT = 178;

const END_YAW = -40;
const END_PITCH = -14;
/** Extra yaw partway through the move, to swing wide around the person */
const YAW_OVERSHOOT = -38;
/** The same, but for the way back */
const DIVE_DETOUR = -28;

/** How much of the desk (cm) to show around the screen when leaning in to play */
const PLAY_MARGIN = 62;

export interface Viewport {
  /** Pixels per centimeter */
  unit: number;
  /** Size of the simulated screen in centimeters */
  screenWidth: number;
  screenHeight: number;
  perspective: number;
}

export function measureViewport(width: number, height: number): Viewport {
  const unit = Math.sqrt(width * height) / SCREEN_SIZE;
  return { unit, screenWidth: width / unit, screenHeight: height / unit, perspective: START_DISTANCE * unit };
}

const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress;
const easeInOut = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

export interface CameraPose {
  /** Distance from the camera to the target */
  distance: number;
  pitch: number;
  yaw: number;
  target: Vec3;
}

export function blendPoses(from: CameraPose, to: CameraPose, progress: number): CameraPose {
  const eased = easeInOut(clamp(progress));
  return {
    distance: lerp(from.distance, to.distance, eased),
    pitch: lerp(from.pitch, to.pitch, eased),
    yaw: lerp(from.yaw, to.yaw, eased),
    target: from.target.map((coord, axis) => lerp(coord, to.target[axis], eased)) as Vec3,
  };
}

/** The screen fills the window, so it lines up pixel-for-pixel with the real page */
export const startPose: CameraPose = { distance: START_DISTANCE, pitch: 0, yaw: 0, target: [0, 0, 0] };

/** How far back the camera has to be to fit everything */
export function widestDistance({ screenWidth, screenHeight }: Viewport) {
  return START_DISTANCE * Math.max(VISIBLE_WIDTH / screenWidth, VISIBLE_HEIGHT / screenHeight);
}

/**
 * Where the camera is while zooming out. `progress` goes from 0 (at the start pose) to 1 (showing the whole room).
 * The camera swings out to the side before it pulls back - otherwise it would leave through the back of the person's
 * head.
 */
export function zoomPose(viewport: Viewport, lookAt: Vec3, progress: number): CameraPose {
  const swing = easeInOut(clamp(progress / 0.6));
  const pull = easeInOut(clamp((progress - 0.1) / 0.9));
  return {
    distance: lerp(START_DISTANCE, widestDistance(viewport), pull),
    pitch: END_PITCH * swing,
    yaw: END_YAW * swing + YAW_OVERSHOOT * Math.sin(Math.PI * swing ** 2) * (1 - pull),
    target: lookAt.map(coord => coord * pull) as Vec3,
  };
}

/**
 * Where the camera is while diving back into the screen from over the person's shoulder. It has to get in front of the
 * person before it can swing to the middle, or it would go through their head.
 */
export function divePose(from: CameraPose, progress: number): CameraPose {
  const closer = blendPoses(from, startPose, progress / 0.75);
  const swing = blendPoses(from, startPose, (progress - 0.3) / 0.7);
  const detour = DIVE_DETOUR * Math.sin(Math.PI * easeInOut(clamp(progress)));
  return { ...closer, pitch: swing.pitch, yaw: swing.yaw + detour };
}

/** Looking over the person's right shoulder, close enough to see the cursor */
export function playPose({ screenWidth, screenHeight }: Viewport): CameraPose {
  const zoom = Math.max((screenWidth + PLAY_MARGIN) / screenWidth, (screenHeight + PLAY_MARGIN) / screenHeight);
  return { distance: START_DISTANCE * zoom, pitch: -26, yaw: -24, target: [16, 17, 12] };
}

export function toTransform({ distance, pitch, yaw, target }: CameraPose, { unit }: Viewport) {
  return [
    `translateZ(${(START_DISTANCE - distance) * unit}px)`,
    `rotateX(${pitch}deg)`,
    `rotateY(${yaw}deg)`,
    `translate3d(${target.map(coord => `${-coord * unit}px`).join(", ")})`,
  ].join(" ");
}

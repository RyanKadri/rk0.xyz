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
const FRAMES = 60;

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

/**
 * Keyframes for the scene's transform. The first is an identity transform, so the screen lines up pixel-for-pixel
 * with the real page. The camera swings out to the side before it pulls back - otherwise it would leave through the
 * back of the person's head.
 */
export function zoomOutKeyframes(viewport: Viewport, lookAt: Vec3): Keyframe[] {
  const { unit, screenWidth, screenHeight } = viewport;
  const endDistance = START_DISTANCE * Math.max(VISIBLE_WIDTH / screenWidth, VISIBLE_HEIGHT / screenHeight);

  return Array.from({ length: FRAMES + 1 }, (_, frame) => {
    const t = frame / FRAMES;
    const swing = easeInOut(clamp(t / 0.6));
    const pull = easeInOut(clamp((t - 0.1) / 0.9));
    const yaw = END_YAW * swing + YAW_OVERSHOOT * Math.sin(Math.PI * swing ** 2) * (1 - pull);
    const distance = lerp(START_DISTANCE, endDistance, pull);
    const target = lookAt.map(coord => `${-coord * pull * unit}px`);
    return {
      transform: [
        `translateZ(${(START_DISTANCE - distance) * unit}px)`,
        `rotateX(${END_PITCH * swing}deg)`,
        `rotateY(${yaw}deg)`,
        `translate3d(${target.join(", ")})`,
      ].join(" "),
    };
  });
}

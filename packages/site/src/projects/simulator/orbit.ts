import { CameraPose, Viewport, widestDistance } from "./camera";
import { Vec3 } from "./geometry";
import { DESK_HEIGHT, PERSON_Z, deskDrop } from "./layout";

/** How far the visitor has moved the camera away from where it would normally be */
export interface Orbit {
  /** Degrees */
  yaw: number;
  pitch: number;
  /** Multiplies the distance to the target */
  zoom: number;
}

export const noOrbit: Orbit = { yaw: 0, pitch: 0, zoom: 1 };

/** The room only has two walls, so don't let anyone turn around and look for the others */
const MIN_YAW = -85;
const MAX_YAW = 30;
/** Between nearly overhead and level with the desk, which also keeps the camera above the floor */
const MIN_PITCH = -80;
const MAX_PITCH = -3;
const MIN_DISTANCE = 45;
const MAX_ZOOM_OUT = 1.3;

/**
 * The camera stays out of a box around the person and their chair, with some room to spare. The box has to include
 * everything the camera can look at. Otherwise, the camera would jump when its line of sight clips a corner.
 */
const PERSON_HALF_WIDTH = 56;
const PERSON_FRONT = -66;
const PERSON_BACK = 65;
const PERSON_HEIGHT = 162;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Moves the camera, as far as the room allows */
export function applyOrbit(base: CameraPose, orbit: Orbit, viewport: Viewport): CameraPose {
  const yaw = clamp(base.yaw + orbit.yaw, MIN_YAW, MAX_YAW);
  const pitch = clamp(base.pitch + orbit.pitch, MIN_PITCH, MAX_PITCH);
  const closest = Math.max(MIN_DISTANCE, distanceToClearPerson(base.target, yaw, pitch, viewport));
  const distance = clamp(base.distance * orbit.zoom, closest, widestDistance(viewport) * MAX_ZOOM_OUT);
  return { ...base, yaw, pitch, distance };
}

/** The orbit that would get the camera from one pose to another. Forgets about any movement that wasn't allowed */
export function orbitBetween(base: CameraPose, pose: CameraPose): Orbit {
  return { yaw: pose.yaw - base.yaw, pitch: pose.pitch - base.pitch, zoom: pose.distance / base.distance };
}

/** Fades an orbit back to nothing as `progress` goes from 0 to 1 */
export function relaxOrbit(orbit: Orbit, progress: number): Orbit {
  const remaining = 1 - progress * progress * (3 - 2 * progress);
  return { yaw: orbit.yaw * remaining, pitch: orbit.pitch * remaining, zoom: orbit.zoom ** remaining };
}

/** Finds where the line from the target to the camera comes out of the box around the person */
function distanceToClearPerson(target: Vec3, yaw: number, pitch: number, viewport: Viewport) {
  const yawRadians = (yaw * Math.PI) / 180;
  const pitchRadians = (pitch * Math.PI) / 180;
  const toCamera: Vec3 = [
    -Math.sin(yawRadians) * Math.cos(pitchRadians),
    Math.sin(pitchRadians),
    Math.cos(yawRadians) * Math.cos(pitchRadians),
  ];
  const floor = deskDrop(viewport) + DESK_HEIGHT;
  const min: Vec3 = [-PERSON_HALF_WIDTH, floor - PERSON_HEIGHT, PERSON_Z + PERSON_FRONT];
  const max: Vec3 = [PERSON_HALF_WIDTH, floor, PERSON_Z + PERSON_BACK];

  const exits = toCamera.map((direction, axis) => {
    if (direction === 0) return Infinity;
    return ((direction > 0 ? max[axis] : min[axis]) - target[axis]) / direction;
  });
  return Math.min(...exits);
}

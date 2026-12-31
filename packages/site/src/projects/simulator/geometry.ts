/**
 * All simulator geometry is in centimeters, using the CSS axes: +x right, +y DOWN, +z toward the viewer.
 * The origin is the center of the monitor's screen.
 */
export type Vec3 = [x: number, y: number, z: number];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, factor: number): Vec3 => [a[0] * factor, a[1] * factor, a[2] * factor];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const magnitude = (a: Vec3) => Math.hypot(...a);
const normalize = (a: Vec3) => scale(a, 1 / (magnitude(a) || 1));

/** Position and rotation (in degrees) that lay a box's z axis along the line between two points */
export function alignBetween(from: Vec3, to: Vec3) {
  const delta = subtract(to, from);
  const [x, y, z] = normalize(delta);
  return {
    center: scale(add(from, to), 0.5),
    length: magnitude(delta),
    pitch: (-Math.asin(y) * 180) / Math.PI,
    yaw: (Math.atan2(x, z) * 180) / Math.PI,
  };
}

/**
 * Two-bone inverse kinematics: where does the elbow go if the hand has to be at `hand`?
 * The elbow bends toward `bendDirection`. If the hand is out of reach, the arm just points at it.
 */
export function solveElbow(shoulder: Vec3, hand: Vec3, upperArm: number, forearm: number, bendDirection: Vec3): Vec3 {
  const reach = subtract(hand, shoulder);
  const distance = Math.min(magnitude(reach), upperArm + forearm);
  const axis = normalize(reach);
  const alongAxis = (upperArm ** 2 - forearm ** 2 + distance ** 2) / (2 * distance);
  const offAxis = Math.sqrt(Math.max(0, upperArm ** 2 - alongAxis ** 2));
  const bend = normalize(subtract(bendDirection, scale(axis, dot(bendDirection, axis))));
  return add(shoulder, add(scale(axis, alongAxis), scale(bend, offAxis)));
}

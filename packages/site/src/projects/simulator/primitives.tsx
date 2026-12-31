import { CSSProperties, ReactNode } from "react";
import { Vec3, alignBetween } from "./geometry";

/** Converts centimeters to a CSS length. --unit is set at the root of the scene */
export const cm = (value: number) => `calc(var(--unit) * ${value})`;

/** Brightness of each face of a box, as if there were a lamp above and behind the person */
const light = { front: 1, back: 0.7, right: 0.84, left: 0.76, top: 1.12, bottom: 0.5 };

function shade(hexColor: string, brightness: number) {
  const channels = [1, 3, 5].map(start => parseInt(hexColor.slice(start, start + 2), 16));
  return `rgb(${channels.map(channel => Math.min(255, Math.round(channel * brightness))).join(" ")})`;
}

interface GroupProps {
  at?: Vec3;
  /** Extra CSS transform functions, applied after moving to `at` */
  rotate?: string;
  children: ReactNode;
}

/** Moves and rotates its children together */
export function Group({ at = [0, 0, 0], rotate = "", children }: GroupProps) {
  return (
    <div
      style={{
        position: "absolute",
        transformStyle: "preserve-3d",
        transform: `translate3d(${at.map(cm).join(", ")}) ${rotate}`,
      }}
    >
      {children}
    </div>
  );
}

interface PlaneProps {
  width: number;
  height: number;
  transform?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** A flat rectangle centered on its parent. Only visible from the front */
export function Plane({ width, height, transform, style, children }: PlaneProps) {
  return (
    <div
      style={{
        position: "absolute",
        width: cm(width),
        height: cm(height),
        left: cm(-width / 2),
        top: cm(-height / 2),
        backfaceVisibility: "hidden",
        transform,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

interface BoxProps {
  /** Center of the box */
  at?: Vec3;
  /** Width (x), height (y) and depth (z) */
  size: Vec3;
  /** Six digit hex color */
  color: string;
  rotate?: string;
}

export function Box({ at, size: [width, height, depth], color, rotate }: BoxProps) {
  const face = (name: keyof typeof light, faceWidth: number, faceHeight: number, turn: string, distance: number) => (
    <Plane
      width={faceWidth}
      height={faceHeight}
      transform={`${turn} translateZ(${cm(distance / 2)})`}
      style={{ backgroundColor: shade(color, light[name]) }}
    />
  );

  return (
    <Group at={at} rotate={rotate}>
      {face("front", width, height, "", depth)}
      {face("back", width, height, "rotateY(180deg)", depth)}
      {face("right", depth, height, "rotateY(90deg)", width)}
      {face("left", depth, height, "rotateY(-90deg)", width)}
      {face("top", width, depth, "rotateX(90deg)", height)}
      {face("bottom", width, depth, "rotateX(-90deg)", height)}
    </Group>
  );
}

interface LimbProps {
  from: Vec3;
  to: Vec3;
  thickness: number;
  color: string;
}

/** A box stretched between two joints */
export function Limb({ from, to, thickness, color }: LimbProps) {
  const { center, length, pitch, yaw } = alignBetween(from, to);
  return (
    <Box
      at={center}
      size={[thickness, thickness, length]}
      color={color}
      rotate={`rotateY(${yaw}deg) rotateX(${pitch}deg)`}
    />
  );
}

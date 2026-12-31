import { cm } from "./primitives";

interface Props {
  /** Position on the screen, as fractions of its width and height */
  x: number;
  y: number;
  isPointer: boolean;
  isPressed: boolean;
  isVisible: boolean;
}

/** The simulated mouse cursor. Much bigger than a real one because the monitor is far away */
export function Cursor({ x, y, isPointer, isPressed, isVisible }: Props) {
  return (
    <svg
      className="cursor"
      viewBox="0 0 12 18"
      style={{
        position: "absolute",
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: cm(1.6),
        height: cm(2.4),
        overflow: "visible",
        pointerEvents: "none",
        opacity: isVisible ? 1 : 0,
        transform: `scale(${isPressed ? 0.75 : 1})`,
        transformOrigin: "0 0",
      }}
    >
      <path
        d="M0 0V14L3.5 11L6 17L8.5 16L6 10.2H10.5Z"
        fill={isPointer ? "#ffca28" : "white"}
        stroke="black"
        strokeLinejoin="round"
      />
    </svg>
  );
}

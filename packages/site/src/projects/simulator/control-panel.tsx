import { styled } from "@mui/material";
import { PointerEvent, useEffect, useRef } from "react";
import { Control } from "./arm-controls";
import { capturePointer } from "./capture-pointer";

const Panel = styled("div")({
  position: "absolute",
  left: 0,
  right: 0,
  bottom: 0,
  padding: "16px max(16px, calc(50% - 360px))",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-end",
  gap: 8,
  pointerEvents: "none",
  "& .joint": {
    display: "grid",
    gridTemplateColumns: "auto auto",
    gap: 6,
    textAlign: "center",
  },
  "& .label": {
    gridColumn: "1 / -1",
    justifySelf: "center",
    padding: "0 8px",
    borderRadius: 4,
    fontSize: 14,
    color: "white",
    backgroundColor: "rgb(0 0 0 / 0.6)",
  },
  "& button": {
    height: 56,
    minWidth: 56,
    padding: "0 8px",
    border: "1px solid #999",
    borderBottomWidth: 5,
    borderRadius: 8,
    font: "inherit",
    fontSize: 20,
    fontWeight: 600,
    color: "#222",
    backgroundColor: "#fafafa",
    pointerEvents: "auto",
    touchAction: "none",
    "&.held": {
      borderBottomWidth: 1,
      transform: "translateY(4px)",
      backgroundColor: "#b2dfdb",
    },
    "& small": {
      display: "block",
      fontSize: 11,
      fontWeight: 400,
    },
  },
  "& .click": {
    gridColumn: "1 / -1",
    width: "min(180px, 24vw)",
  },
});

interface Props {
  held: ReadonlySet<Control>;
  onChange: (control: Control, isHeld: boolean) => void;
}

/** Shows which keys do what. Also works as a set of buttons for people without a keyboard */
export function ControlPanel({ held, onChange }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Holding a key down shouldn't count as a long press, which selects text and takes the touch away from us.
  // React's own touch listeners are passive, so they can't prevent that
  useEffect(() => {
    const panel = panelRef.current!;
    const preventLongPress = (e: TouchEvent) => e.preventDefault();
    panel.addEventListener("touchstart", preventLongPress, { passive: false });
    return () => panel.removeEventListener("touchstart", preventLongPress);
  }, []);

  const key = (control: Control, name: string, action: string) => {
    const release = () => onChange(control, false);
    return (
      <button
        type="button"
        tabIndex={-1}
        className={`${control} ${held.has(control) ? "held" : ""}`}
        onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
          capturePointer(e.currentTarget, e.pointerId);
          onChange(control, true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        // Leave the focus alone so that the keyboard keeps working
        onMouseDown={e => e.preventDefault()}
        onContextMenu={e => e.preventDefault()}
      >
        {name}
        <small>{action}</small>
      </button>
    );
  };

  return (
    <Panel ref={panelRef}>
      <div className="joint">
        <span className="label">Shoulder</span>
        {key("shoulderLeft", "Q", "left")}
        {key("shoulderRight", "W", "right")}
      </div>
      <div className="joint">
        <span className="label">Finger</span>
        {key("click", "Space", "click")}
      </div>
      <div className="joint">
        <span className="label">Elbow</span>
        {key("elbowOut", "O", "out")}
        {key("elbowIn", "P", "in")}
      </div>
    </Panel>
  );
}

import { Button, styled } from "@mui/material";
import { CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArmState, Control, controlKeys, moveArm, restingArm } from "./arm-controls";
import {
  CameraPose,
  Viewport,
  blendPoses,
  measureViewport,
  playPose,
  startPose,
  toTransform,
  zoomPose,
} from "./camera";
import { ControlPanel } from "./control-panel";
import { Cursor } from "./cursor";
import { cursorPosition, sceneCenter } from "./layout";
import { Orbit, applyOrbit, noOrbit, orbitBetween, relaxOrbit } from "./orbit";
import { Scene } from "./scene";
import { useCameraGestures } from "./use-camera-gestures";
import { WebsitePointer } from "./website-pointer";

/** All in seconds */
const ZOOM_DURATION = 4.5;
const LEAN_DURATION = 1;
const LEAVE_DURATION = 1.8;
/** Longest time step, in case the browser stops drawing for a while */
const MAX_STEP = 0.1;

/** Pixels per second */
const SCROLL_SPEED = 700;
const MAX_SCROLL_ATTEMPTS = 60;

/**
 * The dialog is laid out (but invisible) before it opens so that the website inside of it can load and scroll to the
 * right place. Once it opens, it looks exactly like the page it is covering.
 */
const Stage = styled("dialog")({
  display: "block",
  position: "fixed",
  inset: 0,
  width: "100vw",
  height: "100dvh",
  maxWidth: "none",
  maxHeight: "none",
  margin: 0,
  padding: 0,
  border: 0,
  outline: "none",
  // Unlike "hidden", this can't be scrolled by the website when it scrolls something into view
  overflow: "clip",
  backgroundColor: "#cfd8d5",
  // Long presses on phones select the nearest text they can find, even if it isn't what was touched
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTouchCallout: "none",
  // Drags and pinches move the camera
  touchAction: "none",
  cursor: "grab",
  "&.dragging": {
    cursor: "grabbing",
  },
  "&:not([open])": {
    visibility: "hidden",
    pointerEvents: "none",
  },
  "& .scene": {
    position: "absolute",
    left: "50%",
    top: "50%",
    transformStyle: "preserve-3d",
  },
  "& .website": {
    display: "block",
    width: "100%",
    height: "100%",
    border: 0,
    // Only the person at the desk gets to use this website
    pointerEvents: "none",
  },
  "& .hud": {
    transition: "opacity 0.3s, visibility 0.3s",
    "&.hidden": {
      opacity: 0,
      visibility: "hidden",
    },
  },
  "& .menu": {
    position: "absolute",
    top: 16,
    right: 16,
    left: 16,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
    pointerEvents: "none",
    "& button": {
      pointerEvents: "auto",
    },
  },
  "& .lineBreak": {
    flexBasis: "100%",
  },
  "& .hint": {
    padding: "0 8px",
    borderRadius: 4,
    fontSize: 14,
    color: "white",
    backgroundColor: "rgb(0 0 0 / 0.6)",
    pointerEvents: "none",
  },
});

interface Props {
  /** The page to show on the monitor. Should be the page that the simulator is covering */
  src: string;
  /** Called with whatever page is on the monitor at the end. `src` if the person never went anywhere */
  onExit: (path: string, scrollTop: number) => void;
}

export default function ClassWebsiteSimulator({ src, onExit }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<WebsitePointer>(null);
  const heldRef = useRef<ReadonlySet<Control>>(new Set());
  const cameraRef = useRef({
    zoom: 0,
    lean: 0,
    leave: 0,
    leavingFrom: null as CameraPose | null,
    /** Null unless the visitor has moved the camera */
    orbit: null as Orbit | null,
    /** How far along we are in undoing the orbit. Null if we aren't */
    relax: null as number | null,
  });

  const [phase, setPhase] = useState<"loading" | "zoomingOut" | "playing" | "leaving" | "done">("loading");
  const [leaningIn, setLeaningIn] = useState(false);
  const [hasMovedCamera, setHasMovedCamera] = useState(false);
  const [held, setHeld] = useState<ReadonlySet<Control>>(heldRef.current);
  const [arm, setArm] = useState(restingArm);
  const [overClickable, setOverClickable] = useState(false);

  const [windowSize, setWindowSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const viewport = useMemo(() => measureViewport(windowSize.width, windowSize.height), [windowSize]);
  const [websiteUrl] = useState(() => `${src}?level=${countParentWindows() + 1}`);
  const started = phase !== "loading";
  const playing = phase === "playing";

  useEffect(() => {
    const updateSize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Keep the real page where it is so that it still lines up when we zoom back in
  useEffect(() => {
    if (!started) return;
    const { style } = document.documentElement;
    const previousOverflow = style.overflow;
    style.overflow = "hidden";
    return () => {
      style.overflow = previousOverflow;
    };
  }, [started]);

  // Camera
  useLayoutEffect(() => {
    if (!started || phase === "done") return;
    const camera = cameraRef.current;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    return everyFrame(seconds => {
      const advance = (progress: number, duration: number, direction: 1 | -1) =>
        Math.min(1, Math.max(0, progress + (instant ? direction : (direction * seconds) / duration)));

      let pose: CameraPose;
      if (camera.leavingFrom) {
        camera.leave = advance(camera.leave, LEAVE_DURATION, 1);
        pose = blendPoses(camera.leavingFrom, startPose, camera.leave);
      } else {
        // Without leaning in first, leave the way we came
        camera.zoom = advance(camera.zoom, ZOOM_DURATION, phase === "leaving" && !leaningIn ? -1 : 1);
        camera.lean = advance(camera.lean, LEAN_DURATION, leaningIn ? 1 : -1);
        pose = presetPose(viewport, camera.zoom, camera.lean);
        if (camera.orbit) {
          let orbit = camera.orbit;
          if (camera.relax !== null) {
            camera.relax = advance(camera.relax, LEAN_DURATION, 1);
            orbit = relaxOrbit(orbit, camera.relax);
          }
          pose = applyOrbit(pose, orbit, viewport);
          if (camera.relax === 1) camera.orbit = camera.relax = null;
        }
        // It's a straight shot back to the screen from over the shoulder
        if (phase === "leaving" && camera.lean === 1 && !camera.orbit) camera.leavingFrom = pose;
      }
      sceneRef.current!.style.transform = toTransform(pose, viewport);

      if (phase === "zoomingOut" && camera.zoom === 1) setPhase("playing");
      if (phase === "leaving" && (camera.leavingFrom ? camera.leave === 1 : camera.zoom === 0)) setPhase("done");
    });
  }, [started, phase, leaningIn, viewport]);

  useCameraGestures(dialogRef, playing, change => {
    const camera = cameraRef.current;
    const base = presetPose(viewport, camera.zoom, camera.lean);
    const previous = camera.orbit ? relaxOrbit(camera.orbit, camera.relax ?? 0) : noOrbit;
    const wanted = {
      yaw: previous.yaw + change.yaw,
      pitch: previous.pitch + change.pitch,
      zoom: previous.zoom * change.zoom,
    };
    camera.orbit = orbitBetween(base, applyOrbit(base, wanted, viewport));
    camera.relax = null;
    setHasMovedCamera(true);
  });

  // Arm
  const armRef = useRef<ArmState>(restingArm);
  useEffect(() => {
    if (!playing) return;
    return everyFrame(seconds => {
      // Pages on the monitor can grab the focus when they are clicked, which would send them our key presses. Taking it
      // back during the blur event confuses Chrome, so check for it here instead
      if (document.activeElement instanceof HTMLIFrameElement) dialogRef.current?.focus();

      const previous = armRef.current;
      const next = moveArm(previous, heldRef.current, seconds, viewport);
      const moved = next.mouse.x !== previous.mouse.x || next.mouse.z !== previous.mouse.z;
      armRef.current = next;
      if (moved) setArm(next);
      if (next.push !== 0) pointerRef.current?.scrollBy(next.push * SCROLL_SPEED * seconds);

      // Even if the mouse didn't move, the page underneath it might have
      const cursor = cursorPosition(next.mouse, viewport);
      setOverClickable(pointerRef.current?.moveTo(cursor.x * windowSize.width, cursor.y * windowSize.height) ?? false);
    });
  }, [playing, viewport, windowSize]);

  const setControl = useCallback((control: Control, isHeld: boolean) => {
    if (heldRef.current.has(control) === isHeld) return;
    const next = new Set(heldRef.current);
    if (isHeld) next.add(control);
    else next.delete(control);
    heldRef.current = next;
    setHeld(next);
    // Help people see the screen, unless they have already picked their own view
    if (isHeld && !cameraRef.current.orbit) setLeaningIn(true);
    if (control === "click") {
      if (isHeld) pointerRef.current?.press();
      else pointerRef.current?.release();
    }
  }, []);

  // Keyboard
  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const control = controlKeys[e.key.toLowerCase()];
      if (!control || e.ctrlKey || e.metaKey || e.altKey) return;
      // Space still has to work on the real buttons
      if (control === "click" && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      setControl(control, true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const control = controlKeys[e.key.toLowerCase()];
      if (control) setControl(control, false);
    };
    const letGo = () => {
      heldRef.current = new Set();
      setHeld(heldRef.current);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", letGo);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", letGo);
      letGo();
    };
  }, [playing, setControl]);

  const exit = () => {
    const website = pointerRef.current?.website;
    const path = website?.location.pathname ?? src;
    const scrollTop = website?.scrollY ?? window.scrollY;
    // Reality catches up with whatever happened on the monitor
    if (path === src) {
      window.scrollTo({ top: scrollTop, behavior: "instant" });
      dialogRef.current?.close();
    }
    onExit(path, scrollTop);
  };
  const exitRef = useRef(exit);
  useEffect(() => {
    exitRef.current = exit;
  });
  useEffect(() => {
    if (phase === "done") exitRef.current();
  }, [phase]);

  const start = (iframe: HTMLIFrameElement, attempt = 0) => {
    const dialog = dialogRef.current;
    const website = iframe.contentWindow;
    if (!dialog || dialog.open || !website) return;

    website.scrollTo({ top: window.scrollY, behavior: "instant" });
    // The website may not be tall enough to scroll right after it loads (`next dev` hides the body for a moment)
    if (Math.abs(website.scrollY - window.scrollY) > 1 && attempt < MAX_SCROLL_ATTEMPTS) {
      requestAnimationFrame(() => start(iframe, attempt + 1));
      return;
    }
    pointerRef.current = new WebsitePointer(iframe);
    dialog.showModal();
    // By default the first button gets the focus, and then the space bar would press it
    dialog.focus();
    setPhase("zoomingOut");
  };

  /** Moves to one of the preset views */
  const lean = (isIn: boolean) => {
    setLeaningIn(isIn);
    if (cameraRef.current.orbit) cameraRef.current.relax ??= 0;
  };

  const leave = () => {
    if (phase !== "zoomingOut" && phase !== "playing") return;
    const camera = cameraRef.current;
    if (camera.orbit || camera.lean > 0) lean(true);
    setPhase("leaving");
  };

  const hud = playing ? "hud" : "hud hidden";
  return (
    <Stage
      ref={dialogRef}
      tabIndex={-1}
      aria-label="Class Website Simulator"
      style={{ perspective: viewport.perspective }}
      onCancel={e => {
        e.preventDefault();
        leave();
      }}
      // Browsers can insist on closing the dialog if escape is pressed repeatedly
      onClose={() => setPhase("done")}
    >
      <div ref={sceneRef} className="scene" style={{ "--unit": `${viewport.unit}px` } as CSSProperties}>
        <Scene viewport={viewport} mouse={arm.mouse} isPressed={held.has("click")}>
          <iframe
            className="website"
            title="Class website"
            src={websiteUrl}
            tabIndex={-1}
            onLoad={e => start(e.currentTarget)}
          />
          <Cursor
            {...cursorPosition(arm.mouse, viewport)}
            isPointer={overClickable}
            isPressed={held.has("click")}
            isVisible={playing}
          />
        </Scene>
      </div>
      <div className={hud}>
        <ControlPanel held={held} onChange={setControl} />
        <div className="menu">
          <Button
            variant="contained"
            color="inherit"
            onClick={() => {
              lean(!leaningIn);
              dialogRef.current?.focus();
            }}
          >
            {leaningIn ? "Lean back" : "Lean in"}
          </Button>
          <Button variant="contained" onClick={leave}>
            Back to reality
          </Button>
          <div className="lineBreak" />
          {!hasMovedCamera && <div className="hint">Drag to look around. Scroll or pinch to zoom</div>}
        </div>
      </div>
    </Stage>
  );
}

/**
 * How many simulators we are inside of. Safari refuses to load an iframe if its URL is already in use by one of the pages
 * around it, so each level needs a different URL.
 */
function countParentWindows() {
  let count = 0;
  for (let current: Window = window; current.parent !== current; current = current.parent) count++;
  return count;
}

/** Where the camera is if nobody touches it */
function presetPose(viewport: Viewport, zoom: number, lean: number) {
  return blendPoses(zoomPose(viewport, sceneCenter(viewport), zoom), playPose(viewport), lean);
}

/** Calls back with the seconds since the last frame until the returned function is called */
function everyFrame(callback: (seconds: number) => void) {
  let previous = performance.now();
  let request = requestAnimationFrame(function onFrame(now) {
    request = requestAnimationFrame(onFrame);
    callback(Math.min(MAX_STEP, Math.max(0, (now - previous) / 1000)));
    previous = now;
  });
  return () => cancelAnimationFrame(request);
}

import { Button, styled } from "@mui/material";
import { CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { measureViewport, zoomOutKeyframes } from "./camera";
import { Scene, sceneCenter } from "./scene";

const ZOOM_DURATION = 4500;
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
  overflow: "hidden",
  backgroundColor: "#cfd8d5",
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
  },
  "& .exit": {
    position: "absolute",
    top: 16,
    right: 16,
    transition: "opacity 0.3s",
  },
});

interface Props {
  /** The page to show on the monitor. Should be the page that the simulator is covering */
  src: string;
  onExit: () => void;
}

export default function ClassWebsiteSimulator({ src, onExit }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<Animation>(null);
  const [started, setStarted] = useState(false);
  const [zoomedOut, setZoomedOut] = useState(false);
  const [windowSize, setWindowSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const viewport = useMemo(() => measureViewport(windowSize.width, windowSize.height), [windowSize]);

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

  useLayoutEffect(() => {
    if (!started) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = sceneRef.current!.animate(zoomOutKeyframes(viewport, sceneCenter(viewport)), {
      duration: reduceMotion ? 1 : ZOOM_DURATION,
      fill: "both",
    });
    // The camera path depends on the window size. If that changes, pick up where the last animation left off
    const previousZoom = zoomRef.current;
    if (previousZoom) {
      zoom.currentTime = previousZoom.currentTime;
      zoom.playbackRate = previousZoom.playbackRate;
      previousZoom.cancel();
    }
    zoom.onfinish = () => {
      if (zoom.playbackRate > 0) {
        setZoomedOut(true);
      } else {
        dialogRef.current?.close();
      }
    };
    zoomRef.current = zoom;
    return () => {
      zoom.onfinish = null;
    };
  }, [started, viewport]);

  const start = (website: HTMLIFrameElement, attempt = 0) => {
    const dialog = dialogRef.current;
    const websiteWindow = website.contentWindow;
    if (!dialog || dialog.open || !websiteWindow) return;

    websiteWindow.scrollTo({ top: window.scrollY, behavior: "instant" });
    // The website may not be tall enough to scroll right after it loads (`next dev` hides the body for a moment)
    if (Math.abs(websiteWindow.scrollY - window.scrollY) > 1 && attempt < MAX_SCROLL_ATTEMPTS) {
      requestAnimationFrame(() => start(website, attempt + 1));
      return;
    }
    dialog.showModal();
    setStarted(true);
  };

  const zoomBackIn = () => {
    setZoomedOut(false);
    const zoom = zoomRef.current;
    if (zoom && zoom.playbackRate > 0) {
      zoom.reverse();
    }
  };

  return (
    <Stage
      ref={dialogRef}
      aria-label="Class Website Simulator"
      style={{ perspective: viewport.perspective }}
      onCancel={e => {
        e.preventDefault();
        zoomBackIn();
      }}
      onClose={onExit}
    >
      <div ref={sceneRef} className="scene" style={{ "--unit": `${viewport.unit}px` } as CSSProperties}>
        <Scene viewport={viewport}>
          {/* The person at the desk is the one using this website. You are not (until there are controls) */}
          <iframe className="website" title="Class website" src={src} inert onLoad={e => start(e.currentTarget)} />
        </Scene>
      </div>
      <Button
        className="exit"
        variant="contained"
        style={{ opacity: zoomedOut ? 1 : 0, pointerEvents: zoomedOut ? undefined : "none" }}
        onClick={zoomBackIn}
      >
        Back to reality
      </Button>
    </Stage>
  );
}

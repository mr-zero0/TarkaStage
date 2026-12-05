import { Motion, type StageFrame } from "./motion";
import { createRenderer } from "./renderer";
import type { AnyScene } from "./scenes";

export interface Engine {
  /** quick: follow a control the reader is dragging, instead of playing a beat. */
  moveTo(target: StageFrame, quick: boolean): void;
  stop(): void;
}

const QUICK_MS = 140;

export function startEngine(
  canvas: HTMLCanvasElement,
  kind: AnyScene,
  initial: StageFrame,
  onFrame: (frame: StageFrame) => void,
): Engine {
  let renderer = createRenderer(canvas, kind.look);
  const motion = new Motion<StageFrame>(initial);
  const still =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const started = performance.now();
  let request = 0;
  let stale = true;
  let wasMoving = false;
  let lost = false;

  const schedule = (): void => {
    if (request === 0 && !lost && renderer.kind !== "none" && !document.hidden) {
      request = requestAnimationFrame(tick);
    }
  };

  const tick = (now: number): void => {
    request = 0;
    if (lost) {
      return;
    }
    const frame = motion.at(now);
    const moving = !motion.settled(now);
    const redraw = stale || moving || wasMoving;
    wasMoving = moving;
    renderer.draw(
      redraw ? kind.puppets(frame) : null,
      frame,
      still ? 0 : (now - started) / 1000,
      still,
    );
    if (redraw) {
      onFrame(frame);
    }
    stale = false;
    // A settled picture needs no more frames, except that the lit cloth keeps flickering
    // and the puppets keep swaying unless the reader asked for reduced motion.
    if (moving || (!still && renderer.kind === "webgl")) {
      schedule();
    }
  };

  const resize = (): void => {
    if (lost) {
      return;
    }
    const box = canvas.getBoundingClientRect();
    const cssArea = Math.max(1, box.width * box.height);
    const budgetRatio = Math.sqrt(1.6e6 / cssArea);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, budgetRatio);
    renderer.resize(
      Math.max(1, Math.round(box.width * ratio)),
      Math.max(1, Math.round(box.height * ratio)),
    );
    stale = true;
    schedule();
  };

  const onContextLost = (event: Event): void => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(request);
    request = 0;
  };

  const onContextRestored = (): void => {
    renderer.dispose();
    renderer = createRenderer(canvas, kind.look);
    lost = false;
    resize();
  };

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);
  resize();

  return {
    moveTo(target, quick) {
      const now = performance.now();
      const duration = still ? 0 : quick ? QUICK_MS : kind.transitionMs(motion.at(now), target);
      motion.retarget(target, now, duration);
      stale = true;
      schedule();
    },
    stop() {
      cancelAnimationFrame(request);
      request = 0;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      renderer.dispose();
    },
  };
}

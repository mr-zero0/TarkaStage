import { type Frame, Motion } from "./motion";
import { createRenderer } from "./renderer";
import { shipPuppets, transitionMs } from "./ship";

export interface Engine {
  /** quick: follow a control the reader is dragging, instead of playing a beat. */
  moveTo(target: Frame, quick: boolean): void;
  stop(): void;
}

const QUICK_MS = 140;

export function startEngine(
  canvas: HTMLCanvasElement,
  initial: Frame,
  onFrame: (frame: Frame) => void,
): Engine {
  const renderer = createRenderer(canvas);
  const motion = new Motion(initial);
  const still =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const started = performance.now();
  let request = 0;
  let stale = true;

  const schedule = (): void => {
    if (request === 0 && renderer.kind !== "none" && !document.hidden) {
      request = requestAnimationFrame(tick);
    }
  };

  const tick = (now: number): void => {
    request = 0;
    const frame = motion.at(now);
    const moving = !motion.settled(now);
    const redraw = stale || moving;
    renderer.draw(
      redraw ? shipPuppets(frame) : null,
      frame,
      still ? 0 : (now - started) / 1000,
      still,
    );
    if (redraw) {
      onFrame(frame);
    }
    stale = false;
    // A settled picture needs no more frames, except that the lit cloth keeps flickering
    // and the puppet keeps swaying unless the reader asked for reduced motion.
    if (moving || (!still && renderer.kind === "webgl")) {
      schedule();
    }
  };

  const resize = (): void => {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.resize(
      Math.max(1, Math.round(box.width * ratio)),
      Math.max(1, Math.round(box.height * ratio)),
    );
    stale = true;
    schedule();
  };

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  resize();

  return {
    moveTo(target, quick) {
      const now = performance.now();
      const duration = still ? 0 : quick ? QUICK_MS : transitionMs(motion.at(now), target);
      motion.retarget(target, now, duration);
      stale = true;
      schedule();
    },
    stop() {
      cancelAnimationFrame(request);
      request = 0;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      renderer.dispose();
    },
  };
}

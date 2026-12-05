import { useEffect, useRef } from "react";

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

const MOTE_COUNT = 28;

function makeMotes(): Mote[] {
  return Array.from({ length: MOTE_COUNT }, (_, index) => {
    const seed = Math.sin(index * 91.7 + 13.3) * 43758.5453;
    const f1 = seed - Math.floor(seed);
    const f2 = ((index * 0.6180339887) % 1 + 1) % 1;
    return {
      x: f1,
      y: f2,
      vx: (f1 - 0.5) * 0.012,
      vy: -0.008 - (index % 5) * 0.003,
      radius: 1 + (index % 3) * 0.75,
      phase: index * 0.7,
    };
  });
}

/**
 * Ambient lamp-light and drifting dust-mote backdrop for the landing hero.
 * Follows pointer position gently and pauses automatically when hidden or reduced-motion is set.
 */
export function HomeHeroCanvas({ focusX, focusY }: { focusX: number; focusY: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: focusX, y: focusY });
  pointer.current = { x: focusX, y: focusY };

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) {
      return undefined;
    }

    const still =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motes = makeMotes();
    let frameId = 0;
    let last = performance.now();
    let currentX = pointer.current.x;
    let currentY = pointer.current.y;

    const resize = () => {
      const box = node.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      node.width = Math.max(1, Math.round(box.width * ratio));
      node.height = Math.max(1, Math.round(box.height * ratio));
    };

    const draw = (now: number) => {
      frameId = 0;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const { width, height } = node;

      const seconds = now / 1000;
      const idleX = still ? 0 : Math.sin(seconds * 0.35) * 0.04;
      const idleY = still ? 0 : Math.cos(seconds * 0.28) * 0.025;
      currentX += (pointer.current.x + idleX - currentX) * (still ? 1 : 0.08);
      currentY += (pointer.current.y + idleY - currentY) * (still ? 1 : 0.08);

      context.clearRect(0, 0, width, height);

      // Warm amber lamp wash tracking pointer and gentle breathing drift.
      const lx = width * currentX;
      const ly = height * currentY;
      const glow = context.createRadialGradient(lx, ly, 0, lx, ly, Math.max(width, height) * 0.72);
      glow.addColorStop(0, "rgba(242, 194, 107, 0.22)");
      glow.addColorStop(0.45, "rgba(166, 58, 43, 0.09)");
      glow.addColorStop(1, "rgba(36, 22, 15, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      // Soft suspended shadow-theatre rays.
      context.save();
      context.globalCompositeOperation = "screen";
      for (const [offset, alpha] of [
        [-0.14, 0.04],
        [0.08, 0.055],
        [0.26, 0.03],
      ]) {
        const ray = context.createLinearGradient(lx, 0, lx + width * offset, height);
        ray.addColorStop(0, `rgba(242, 194, 107, ${alpha})`);
        ray.addColorStop(1, "rgba(242, 194, 107, 0)");
        context.fillStyle = ray;
        context.beginPath();
        context.moveTo(lx - width * 0.08, 0);
        context.lineTo(lx + width * 0.08, 0);
        context.lineTo(lx + width * (offset + 0.24), height);
        context.lineTo(lx + width * (offset - 0.12), height);
        context.closePath();
        context.fill();
      }
      context.restore();

      // Gentle drifting cloth motes.
      for (const mote of motes) {
        if (!still) {
          mote.x = (mote.x + mote.vx * dt + 1) % 1;
          mote.y = (mote.y + mote.vy * dt + 1) % 1;
        }
        const twinkle = still ? 0.45 : 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(seconds * 1.4 + mote.phase));
        context.fillStyle = `rgba(246, 235, 213, ${twinkle.toFixed(3)})`;
        context.beginPath();
        context.arc(mote.x * width, mote.y * height, mote.radius, 0, Math.PI * 2);
        context.fill();
      }

      if (!still && !document.hidden) {
        frameId = requestAnimationFrame(draw);
      }
    };

    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    observer?.observe(node);
    const onVisibility = () => {
      if (!document.hidden && !still && frameId === 0) {
        last = performance.now();
        frameId = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    frameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameId);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvas} className="hero-canvas" aria-hidden="true" />;
}

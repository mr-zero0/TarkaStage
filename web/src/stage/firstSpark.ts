import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, placed, rect } from "./puppet";

/** Theism (nested lanterns/gears tracing finite dependent things back to an unborrowed origin) frame. */
export interface FirstSparkFrame extends StageFrame {
  /** 0 = isolated links, 100 = illuminating source linking all finite lamps. */
  depth: number;
}

export function firstSparkTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): FirstSparkFrame {
  if (params === null) {
    return { light: 0.48, depth: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.28 };
  }
  const own = typeof params.depth === "number" ? params.depth : 25;
  const depth = Math.min(100, Math.max(0, slider ?? own));
  const t = depth / 100;
  return {
    light: 0.46 + 0.54 * t,
    depth,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.26,
  };
}

export function firstSparkPuppets(frame: FirstSparkFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.depth / 100));

  // Unborrowed radiant Source crown near upper center.
  shapes.push({
    role: "primary-source",
    layer: "dye",
    alpha: 0.5 + 0.5 * t,
    points: disc(512, 134, 44 + 14 * t, 28),
  });

  // Chain of dependent lanterns hanging below, lit progressively down the arc.
  for (let i = 0; i < 5; i += 1) {
    const cx = 232 + i * 140;
    const cy = 285 + (i % 2) * 32;
    const lit = clamp01(t * 1.4 - i * 0.14);
    shapes.push({
      role: `thread-${i}`,
      layer: "far",
      alpha: 0.4 + 0.55 * lit,
      points: [512, 165, cx, cy - 28, cx + 4, cy - 28, 518, 165],
    });
    shapes.push({
      role: `lamp-housing-${i}`,
      layer: "near",
      alpha: 1,
      points: rect(cx - 22, cy - 26, 44, 56),
    });
    shapes.push({
      role: `lamp-core-${i}`,
      layer: "dye",
      alpha: 0.25 + 0.75 * lit,
      points: disc(cx, cy + 2, 16 + 4 * lit, 16),
    });
    shapes.push({
      role: `lamp-crown-${i}`,
      layer: "near",
      alpha: 0.9,
      points: placed(rect(-14, -36, 28, 10), cx, cy, 1, 0),
    });
  }

  return { shapes };
}

export const FIRST_SPARK: SceneKind<FirstSparkFrame> = {
  look: { ground: "earth", sway: 0.55, pivot: [512, 466], dye: [0.98, 0.84, 0.45] },
  target: firstSparkTarget,
  puppets: firstSparkPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.depth - from.depth) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.depth) / 100),
};

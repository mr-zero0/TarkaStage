import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Aristotle's Golden Mean frame. */
export interface ScaleFrame extends StageFrame {
  /** 0 = cowardice, 50 = balanced courage (Golden Mean), 100 = recklessness. */
  boldness: number;
  /** 0 = faint opening silhouette, 1 = active scale. */
  settled: number;
}

const PIVOT = { x: 512, y: 208 };
const ARM = 196;
const CORD = 128;

export function scaleTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): ScaleFrame {
  if (params === null) {
    return {
      light: 0.48,
      boldness: 50,
      settled: 0,
      zoom: 1,
      camX: 512,
      camY: 296,
      lampX: 0.5,
      lampY: 0.38,
    };
  }
  const own = typeof params.boldness === "number" ? params.boldness : 50;
  const boldness = Math.min(100, Math.max(0, slider ?? own));
  const settled = params.settled === true ? 1 : 0.85;
  const balance = 1 - Math.abs(boldness - 50) / 50;
  return {
    light: 0.54 + 0.46 * balance,
    boldness,
    settled,
    zoom: 0.98 + 0.08 * balance,
    camX: 512 + (boldness - 50) * 0.45,
    camY: 294,
    lampX: 0.5 + ((boldness - 50) / 50) * 0.08,
    lampY: 0.38 - 0.06 * balance,
  };
}

function panShapes(
  shapes: Shape[],
  cx: number,
  cy: number,
  weight: number,
  side: "left" | "right",
): void {
  const dropY = cy + CORD;
  for (const offset of [-32, 32]) {
    shapes.push({
      role: `${side}-cord`,
      layer: "near",
      alpha: 0.85,
      points: [cx - 2, cy, cx + 2, cy, cx + offset + 2, dropY, cx + offset - 2, dropY],
    });
  }
  // Curved weighing bowl.
  shapes.push({
    role: `${side}-pan`,
    layer: "near",
    alpha: 1,
    points: [cx - 46, dropY, cx + 46, dropY, cx + 30, dropY + 24, cx - 30, dropY + 24],
  });
  // Dyed weight inside the pan grows with excess on that side.
  const radius = 12 + 16 * weight;
  shapes.push({
    role: `${side}-weight`,
    layer: "dye",
    alpha: 0.65 + 0.35 * weight,
    points: disc(cx, dropY - radius * 0.55, radius, 20),
  });
}

export function scalePuppets(frame: ScaleFrame): PuppetList {
  const shapes: Shape[] = [];
  const off = (frame.boldness - 50) / 50;
  const balance = clamp01(1 - Math.abs(off));
  const tilt = off * 0.38;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const fade = easeInOut(clamp01(frame.settled));

  // Stand base & upright pillar.
  shapes.push({ role: "stand-base", layer: "near", alpha: 1, points: rect(408, 434, 208, 22) });
  shapes.push({
    role: "stand-step",
    layer: "near",
    alpha: 1,
    points: rect(452, 412, 120, 22),
  });
  shapes.push({ role: "pillar", layer: "near", alpha: 1, points: rect(502, 204, 20, 212) });

  // Soft far shadow of the balanced ideal bar behind the live tilting beam.
  shapes.push({
    role: "ideal-guide",
    layer: "far",
    alpha: 0.35 * fade,
    points: rect(PIVOT.x - ARM, PIVOT.y - 4, ARM * 2, 8),
  });

  // Tilting scale beam.
  shapes.push({
    role: "beam",
    layer: "near",
    alpha: 1,
    points: placed(rect(-ARM - 10, -7, (ARM + 10) * 2, 14), PIVOT.x, PIVOT.y, 1, tilt),
  });

  // Hanging left & right pans stay upright under gravity.
  const leftTip = { x: PIVOT.x - ARM * cos, y: PIVOT.y - ARM * sin };
  const rightTip = { x: PIVOT.x + ARM * cos, y: PIVOT.y + ARM * sin };
  panShapes(shapes, leftTip.x, leftTip.y, clamp01(0.5 - off * 0.5), "left");
  panShapes(shapes, rightTip.x, rightTip.y, clamp01(0.5 + off * 0.5), "right");

  // Central dyed-leather diamond glows strongest when centered at the Golden Mean.
  shapes.push({
    role: "fulcrum-jewel",
    layer: "dye",
    alpha: 0.35 + 0.65 * balance,
    points: placed(almond(26 * (0.7 + 0.4 * balance), 16 * (0.7 + 0.4 * balance)), PIVOT.x, PIVOT.y, 1, Math.PI / 2),
  });
  shapes.push({
    role: "pivot-pin",
    layer: "near",
    alpha: 1,
    points: disc(PIVOT.x, PIVOT.y, 8, 16),
  });

  return { shapes };
}

export const SCALE: SceneKind<ScaleFrame> = {
  look: { ground: "none", sway: 0.55, pivot: [512, 208], dye: [0.88, 0.38, 0.16] },
  target: scaleTarget,
  puppets: scalePuppets,
  transitionMs: (from, to) => Math.max(800, Math.abs(to.boldness - from.boldness) * 18),
  readout: (frame, { numbers, max }) =>
    `${numbers.format(Math.round(frame.boldness))} / ${numbers.format(max)}`,
};

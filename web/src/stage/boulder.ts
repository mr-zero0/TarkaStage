import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, placed, rect, smooth } from "./puppet";

/** Existentialism (climbing the mountain ridge) frame. */
export interface BoulderFrame extends StageFrame {
  /** 0 = bottom of slope, 100 = ridge summit. */
  climb: number;
  /** 0 = uncarved drifting stone, 1 = summit beacon lit. */
  carved: number;
}

const SLOPE_START = { x: 204, y: 454 };
const SLOPE_END = { x: 808, y: 232 };

export function boulderTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): BoulderFrame {
  if (params === null) {
    return {
      light: 0.44,
      climb: 10,
      carved: 0,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.35,
      lampY: 0.48,
    };
  }
  const own = typeof params.climb === "number" ? params.climb : 10;
  const climb = Math.min(100, Math.max(0, slider ?? own));
  const t = climb / 100;
  const carved = params.carved === true || t > 0.65 ? 1 : 0;
  return {
    light: 0.46 + 0.54 * t,
    climb,
    carved,
    zoom: 1,
    camX: 460 + 80 * t,
    camY: 324 - 24 * t,
    lampX: 0.28 + 0.5 * t,
    lampY: 0.5 - 0.2 * t,
  };
}

export function boulderPuppets(frame: BoulderFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = clamp01(frame.climb / 100);
  const lit = easeInOut(clamp01(frame.carved));

  // Mountain ridge silhouette rising from bottom-left to upper-right.
  shapes.push({
    role: "mountain-ridge",
    layer: "near",
    alpha: 1,
    points: [110, 470, SLOPE_START.x, SLOPE_START.y, SLOPE_END.x, SLOPE_END.y, 900, 260, 900, 470],
  });

  // Distant second peak for depth.
  shapes.push({
    role: "far-peak",
    layer: "far",
    alpha: 0.5,
    points: [420, 470, 620, 250, 740, 310, 880, 470],
  });

  // Boulder position along the slope.
  const bx = SLOPE_START.x + 84 + (SLOPE_END.x - SLOPE_START.x - 144) * t;
  const by = SLOPE_START.y - 34 + (SLOPE_END.y - SLOPE_START.y + 42) * t;
  const radius = 34;
  shapes.push({
    role: "boulder",
    layer: "near",
    alpha: 1,
    points: placed(
      smooth([
        0, -radius, 24, -24, radius, -4, 26, 24, 0, radius, -26, 24, -radius, 2, -24, -26,
      ]),
      bx,
      by - radius * 0.65,
      1,
      t * 4.5,
    ),
  });

  // Climber leaning forward behind the boulder.
  const cx = bx - 52;
  const cy = by + 18;
  shapes.push({
    role: "climber-legs",
    layer: "near",
    alpha: 1,
    points: placed(limb([-14, 0, -4, -26, 6, -44], [5, 5.5, 6.5]), cx, cy),
  });
  shapes.push({
    role: "climber-back-leg",
    layer: "near",
    alpha: 1,
    points: placed(limb([-30, 8, -16, -20, 4, -44], [4.5, 5.5, 6]), cx, cy),
  });
  shapes.push({
    role: "climber-torso",
    layer: "near",
    alpha: 1,
    points: placed(limb([0, -44, 14, -68, 28, -86], [7.5, 8.5, 6.5]), cx, cy),
  });
  shapes.push({
    role: "climber-head",
    layer: "near",
    alpha: 1,
    points: disc(cx + 30, cy - 98, 9.5, 16),
  });
  shapes.push({
    role: "climber-arms",
    layer: "near",
    alpha: 1,
    points: placed(limb([20, -78, 36, -70, 52, -56], [5, 4.5, 4]), cx, cy),
  });

  // Summit marker & dyed beacon glowing as the climber owns the climb.
  shapes.push({
    role: "summit-staff",
    layer: "near",
    alpha: 0.65 + 0.35 * lit,
    points: rect(SLOPE_END.x - 4, SLOPE_END.y - 74, 8, 76),
  });
  shapes.push({
    role: "summit-beacon",
    layer: "dye",
    alpha: 0.3 + 0.7 * Math.max(t, lit),
    points: disc(SLOPE_END.x, SLOPE_END.y - 84, 14 + 8 * t, 18),
  });

  return { shapes };
}

export const BOULDER: SceneKind<BoulderFrame> = {
  look: { ground: "earth", sway: 0.55, pivot: [512, 460], dye: [0.94, 0.52, 0.2] },
  target: boulderTarget,
  puppets: boulderPuppets,
  transitionMs: (from, to) => Math.max(900, Math.abs(to.climb - from.climb) * 18),
  readout: (frame, { percent }) => percent.format(Math.round(frame.climb) / 100),
};

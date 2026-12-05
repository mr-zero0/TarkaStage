import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, placed, rect } from "./puppet";

/** Confucius (respect and ritual tuning community chimes into harmony) frame. */
export interface CourtyardChimesFrame extends StageFrame {
  /** 0 = uneven clashing chimes, 100 = poised resonant order. */
  harmony: number;
}

export function courtyardChimesTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CourtyardChimesFrame {
  if (params === null) {
    return {
      light: 0.48,
      harmony: 15,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.5,
      lampY: 0.38,
    };
  }
  const own = typeof params.harmony === "number" ? params.harmony : 20;
  const harmony = Math.min(100, Math.max(0, slider ?? own));
  const t = harmony / 100;
  return {
    light: 0.45 + 0.55 * t,
    harmony,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.36,
  };
}

export function courtyardChimesPuppets(frame: CourtyardChimesFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.harmony / 100));
  const discord = 1 - t;

  // Crossbeam and posts of the courtyard chime rack.
  shapes.push({
    role: "rack-beam",
    layer: "near",
    alpha: 1,
    points: rect(184, 152, 656, 16),
  });
  shapes.push({
    role: "rack-left",
    layer: "near",
    alpha: 1,
    points: rect(206, 168, 22, 298),
  });
  shapes.push({
    role: "rack-right",
    layer: "near",
    alpha: 1,
    points: rect(796, 168, 22, 298),
  });

  // Five suspended chimes: crooked and uneven at low harmony, aligned and glowing at 100.
  const offsets = [-0.28, 0.22, -0.18, 0.26, -0.2];
  const heights = [150, 128, 112, 128, 150];
  for (let i = 0; i < 5; i += 1) {
    const cx = 312 + i * 100;
    const tilt = offsets[i] * discord;
    const drop = (i % 2 === 0 ? 28 : -22) * discord;
    shapes.push({
      role: `cord-${i}`,
      layer: "far",
      alpha: 0.7,
      points: rect(cx - 2, 168, 4, 54 + drop * 0.4),
    });
    shapes.push({
      role: `chime-${i}`,
      layer: "near",
      alpha: 1,
      points: placed(rect(-20, 0, 40, heights[i]), cx, 220 + drop, 1, tilt),
    });
    shapes.push({
      role: `chime-glow-${i}`,
      layer: "dye",
      alpha: 0.2 + 0.75 * t,
      points: disc(cx, 220 + drop + heights[i] * 0.5, 16 + 10 * t, 16),
    });
  }

  return { shapes };
}

export const COURTYARD_CHIMES: SceneKind<CourtyardChimesFrame> = {
  look: { ground: "earth", sway: 0.85, pivot: [512, 160], dye: [0.92, 0.66, 0.24] },
  target: courtyardChimesTarget,
  puppets: courtyardChimesPuppets,
  transitionMs: (from, to) => Math.max(750, Math.abs(to.harmony - from.harmony) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.harmony) / 100),
};

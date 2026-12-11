import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Zhuāngzi Butterfly Dream frame: blurring who wakes and who dreams. */
export interface ButterflyDreamFrame extends StageFrame {
  drift: number;
}

export function butterflyDreamTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): ButterflyDreamFrame {
  if (params === null) {
    return { light: 0.48, drift: 25, zoom: 1, camX: 512, camY: 320, lampX: 0.45, lampY: 0.36 };
  }
  const drift = readPercent(params, "drift", slider, 55);
  const t = drift / 100;
  return {
    light: 0.5 + 0.46 * t,
    drift,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.42 + 0.16 * t,
    lampY: 0.35,
  };
}

export function butterflyDreamPuppets(frame: ButterflyDreamFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.drift / 100));

  // Resting scholar mat & dreaming silhouette.
  shapes.push({ role: "scholar-mat", layer: "near", alpha: 1, points: rect(170, 418, 280, 26) });
  shapes.push({ role: "sleeper-head", layer: "near", alpha: 1 - t * 0.45, points: disc(240, 385, 24, 16) });
  shapes.push({ role: "sleeper-body", layer: "near", alpha: 1 - t * 0.45, points: rect(272, 378, 130, 34) });

  // Aloft golden butterfly expanding as perspective shifts.
  const bx = 540 + t * 130;
  const by = 295 - t * 75;
  shapes.push({
    role: "wing-left",
    layer: "dye",
    alpha: 0.38 + 0.62 * t,
    points: placed(almond(58 + t * 24, 34), bx - 38, by, 1, -0.45),
  });
  shapes.push({
    role: "wing-right",
    layer: "dye",
    alpha: 0.38 + 0.62 * t,
    points: placed(almond(58 + t * 24, 34), bx + 38, by, 1, 0.45),
  });
  shapes.push({ role: "butterfly-body", layer: "near", alpha: 0.95, points: rect(bx - 5, by - 36, 10, 72) });

  return { shapes };
}

export const BUTTERFLY_DREAM: SceneKind<ButterflyDreamFrame> = {
  look: { ground: "earth", sway: 0.7, pivot: [512, 444], dye: [0.95, 0.78, 0.36] },
  target: butterflyDreamTarget,
  puppets: butterflyDreamPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.drift - from.drift) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.drift) / 100),
};

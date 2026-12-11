import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, cloud, disc, placed, rect } from "./puppet";

/** Cārvāka Empiricism frame: direct earthen senses illuminating real vessels over unseen smoke. */
export interface SensoryTorchFrame extends StageFrame {
  proof: number;
}

export function sensoryTorchTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): SensoryTorchFrame {
  if (params === null) {
    return { light: 0.45, proof: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.32, lampY: 0.42 };
  }
  const proof = readPercent(params, "proof", slider, 40);
  const t = proof / 100;
  return {
    light: 0.45 + 0.55 * t,
    proof,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.34 + 0.16 * t,
    lampY: 0.42 - 0.06 * t,
  };
}

export function sensoryTorchPuppets(frame: SensoryTorchFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.proof / 100));

  // Stone market table with real terracotta vessels on the ground.
  shapes.push({ role: "table-slab", layer: "near", alpha: 1, points: rect(150, 424, 724, 34) });
  shapes.push({ role: "clay-lamp", layer: "near", alpha: 1, points: [250, 424, 345, 424, 365, 396, 232, 396] });
  shapes.push({
    role: "lamp-flame",
    layer: "dye",
    alpha: 0.45 + 0.55 * t,
    points: placed(almond(26 + t * 20, 14 + t * 10), 298, 355 - t * 14, 1, -Math.PI / 2),
  });

  // Solid tangible pottery illuminated by direct sight.
  shapes.push({ role: "pot-body", layer: "near", alpha: 0.45 + 0.55 * t, points: disc(520, 364, 58, 22) });
  shapes.push({ role: "pot-rim", layer: "near", alpha: 0.45 + 0.55 * t, points: rect(492, 294, 56, 20) });
  shapes.push({ role: "fruit-bowl", layer: "dye", alpha: 0.35 + 0.65 * t, points: disc(705, 392, 42, 18) });

  // Unseen ghostly hearsay shapes dissolve as empirical clarity rises.
  shapes.push({
    role: "phantom-smoke",
    layer: "far",
    alpha: Math.max(0.05, (1 - t) * 0.78),
    points: cloud(660, 155 - t * 40, 0.72),
  });

  return { shapes };
}

export const SENSORY_TORCH: SceneKind<SensoryTorchFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 458], dye: [0.96, 0.62, 0.25] },
  target: sensoryTorchTarget,
  puppets: sensoryTorchPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.proof - from.proof) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.proof) / 100),
};

import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, cloud, disc, placed, rect } from "./puppet";

/** Rationalism frame: geometric proof snapping clean truths out of blurry guesswork. */
export interface EuclidPrismFrame extends StageFrame {
  deduction: number;
}

export function euclidPrismTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): EuclidPrismFrame {
  if (params === null) {
    return { light: 0.5, deduction: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const deduction = readPercent(params, "deduction", slider, 55);
  const t = deduction / 100;
  return {
    light: 0.48 + 0.5 * t,
    deduction,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function euclidPrismPuppets(frame: EuclidPrismFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.deduction / 100));

  // Brass drafting compass legs + inscribed triangle of deductive axioms.
  const skew = (1 - t) * 75;
  shapes.push({
    role: "axiom-circle",
    layer: "near",
    alpha: 0.4 + 0.6 * t,
    points: disc(512, 290, 128, 30),
    hole: { x: 512, y: 290, r: 108 },
  });
  shapes.push({
    role: "proof-triangle",
    layer: "dye",
    alpha: 0.35 + 0.65 * t,
    points: [512, 165 - skew * 0.2, 628 + skew * 0.4, 378, 396 - skew * 0.4, 378],
  });
  shapes.push({
    role: "compass-pivot",
    layer: "near",
    alpha: 1,
    points: placed(rect(-8, -50, 16, 100), 512, 145, 1, (1 - t) * 0.35),
  });
  shapes.push({
    role: "blur-cloud",
    layer: "far",
    alpha: Math.max(0.06, (1 - t) * 0.72),
    points: cloud(512 - t * 140, 290, 0.8),
  });

  return { shapes };
}

export const EUCLID_PRISM: SceneKind<EuclidPrismFrame> = {
  look: { ground: "none", sway: 0.3, pivot: [512, 320], dye: [0.92, 0.8, 0.48] },
  target: euclidPrismTarget,
  puppets: euclidPrismPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.deduction - from.deduction) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.deduction) / 100),
};

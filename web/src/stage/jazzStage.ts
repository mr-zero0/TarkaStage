import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, placed, rect } from "./puppet";

/** Simone de Beauvoir (personal freedom realized together with others' freedom) frame. */
export interface JazzStageFrame extends StageFrame {
  /** 0 = isolated spotlight, 100 = shared open stage ensemble. */
  shared_freedom: number;
}

export function jazzStageTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): JazzStageFrame {
  if (params === null) {
    return {
      light: 0.45,
      shared_freedom: 20,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.3,
      lampY: 0.38,
    };
  }
  const own = typeof params.shared_freedom === "number" ? params.shared_freedom : 30;
  const shared_freedom = Math.min(100, Math.max(0, slider ?? own));
  const t = shared_freedom / 100;
  return {
    light: 0.44 + 0.56 * t,
    shared_freedom,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.3 + 0.2 * t,
    lampY: 0.36,
  };
}

export function jazzStagePuppets(frame: JazzStageFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.shared_freedom / 100));

  // Raised shared stage deck.
  shapes.push({
    role: "stage-deck",
    layer: "near",
    alpha: 1,
    points: rect(150, 426, 724, 40),
  });

  // Three figures stepping forward into shared spotlight arches as shared_freedom rises.
  const xs = [312, 512, 712];
  for (let i = 0; i < 3; i += 1) {
    const cx = xs[i];
    const lit = i === 0 ? 1 : clamp01(t * 1.35 - (i - 1) * 0.25);
    const cy = 426 - lit * 8;
    shapes.push({
      role: `figure-body-${i}`,
      layer: lit > 0.4 ? "near" : "far",
      alpha: 0.42 + 0.58 * lit,
      points: placed(limb([0, 0, 0, -56, 0, -96], [10, 12, 9]), cx, cy),
    });
    shapes.push({
      role: `figure-head-${i}`,
      layer: lit > 0.4 ? "near" : "far",
      alpha: 0.42 + 0.58 * lit,
      points: disc(cx, cy - 114, 12, 16),
    });
    shapes.push({
      role: `figure-aura-${i}`,
      layer: "dye",
      alpha: 0.15 + 0.65 * lit,
      points: disc(cx, cy - 86, 28 + 22 * lit, 20),
    });
  }

  // Overhead connecting arch light linking all three players.
  shapes.push({
    role: "shared-arch",
    layer: "dye",
    alpha: 0.18 + 0.72 * t,
    points: [290, 212, 512, 164 - 16 * t, 734, 212, 734, 224, 512, 178 - 16 * t, 290, 224],
  });

  return { shapes };
}

export const JAZZ_STAGE: SceneKind<JazzStageFrame> = {
  look: { ground: "earth", sway: 0.6, pivot: [512, 426], dye: [0.95, 0.64, 0.28] },
  target: jazzStageTarget,
  puppets: jazzStagePuppets,
  transitionMs: (from, to) => Math.max(750, Math.abs(to.shared_freedom - from.shared_freedom) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.shared_freedom) / 100),
};

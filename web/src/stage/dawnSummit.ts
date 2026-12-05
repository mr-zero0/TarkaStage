import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, limb, placed, rect } from "./puppet";

/** Friedrich Nietzsche (climbing past fallen pillars into creative solar affirmation / amor fati) frame. */
export interface DawnSummitFrame extends StageFrame {
  /** 0 = cold twilight gloom, 100 = blazing dawn summit. */
  affirmation: number;
}

export function dawnSummitTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): DawnSummitFrame {
  if (params === null) {
    return { light: 0.44, affirmation: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.55, lampY: 0.34 };
  }
  const own = typeof params.affirmation === "number" ? params.affirmation : 25;
  const affirmation = Math.min(100, Math.max(0, slider ?? own));
  const t = affirmation / 100;
  return {
    light: 0.42 + 0.58 * t,
    affirmation,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.56,
    lampY: 0.38 - 0.14 * t,
  };
}

export function dawnSummitPuppets(frame: DawnSummitFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.affirmation / 100));

  // Rising golden alpine sun.
  shapes.push({
    role: "alpine-sun",
    layer: "dye",
    alpha: 0.35 + 0.65 * t,
    points: disc(690, 290 - t * 145, 42 + 18 * t, 28),
  });

  // Crisp alpine ridge beneath the climber.
  shapes.push({
    role: "ridge",
    layer: "near",
    alpha: 1,
    points: [90, 520, 280, 360, 480, 260, 680, 390, 930, 520],
  });

  // Broken inherited marble column lying lower left.
  shapes.push({
    role: "fallen-pillar",
    layer: "far",
    alpha: 0.72,
    points: placed(rect(0, 0, 125, 28), 160, 445, 1, 0.22),
  });

  // Standing figure on summit raising arm toward dawn horizon.
  shapes.push({ role: "walker-torso", layer: "near", alpha: 1, points: rect(468, 198, 22, 62) });
  shapes.push({ role: "walker-head", layer: "near", alpha: 1, points: disc(479, 180, 15, 16) });
  shapes.push({
    role: "walker-arm",
    layer: "near",
    alpha: 1,
    points: limb([486, 208, 524, 175 - 24 * t], [10, 7]),
  });

  // Soaring high-altitude eagle arcing smoothly above the summit.
  shapes.push({
    role: "eagle",
    layer: "dye",
    alpha: 0.4 + 0.6 * t,
    points: placed(almond(84, 11), 620, 145 - t * 25, 1, -0.22),
  });

  return { shapes };
}

export const DAWN_SUMMIT: SceneKind<DawnSummitFrame> = {
  look: { ground: "earth", sway: 0.6, pivot: [512, 466], dye: [0.97, 0.71, 0.34] },
  target: dawnSummitTarget,
  puppets: dawnSummitPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.affirmation - from.affirmation) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.affirmation) / 100),
};

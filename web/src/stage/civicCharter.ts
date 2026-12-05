import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, rect } from "./puppet";

/** John Locke (power tipping away from lone crown decree toward shared citizen pillars) frame. */
export interface CivicCharterFrame extends StageFrame {
  /** 0 = top-heavy royal decree, 100 = balanced citizen charter pillars. */
  consent: number;
}

export function civicCharterTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CivicCharterFrame {
  if (params === null) {
    return { light: 0.48, consent: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const own = typeof params.consent === "number" ? params.consent : 25;
  const consent = Math.min(100, Math.max(0, slider ?? own));
  const t = consent / 100;
  return {
    light: 0.45 + 0.55 * t,
    consent,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.35,
  };
}

export function civicCharterPuppets(frame: CivicCharterFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.consent / 100));

  // Shared constitutional architrave settling level as citizen consent rises.
  const tilt = (1 - t) * 52;
  shapes.push({
    role: "charter-beam",
    layer: "near",
    alpha: 1,
    points: [210, 210 + tilt, 814, 210 - tilt, 814, 236 - tilt, 210, 236 + tilt],
  });

  // Five equal citizen pillars lighting up underneath the charter beam.
  for (let i = 0; i < 5; i += 1) {
    const x = 264 + i * 124;
    const active = clamp01(t * 1.3 - i * 0.12);
    shapes.push({
      role: `citizen-pillar-${i}`,
      layer: "near",
      alpha: 0.5 + 0.5 * active,
      points: rect(x - 16, 250 + (1 - active) * 55, 32, 165 - (1 - active) * 55),
    });
    shapes.push({
      role: `citizen-head-${i}`,
      layer: "dye",
      alpha: 0.3 + 0.7 * active,
      points: disc(x, 444, 15, 16),
    });
  }

  // Luminous shared seal at center of the charter.
  shapes.push({
    role: "civic-seal",
    layer: "dye",
    alpha: 0.35 + 0.65 * t,
    points: disc(512, 155, 28 + 10 * t, 24),
  });
  shapes.push({
    role: "foundation",
    layer: "near",
    alpha: 1,
    points: limb([190, 485, 834, 485], [14, 14]),
  });

  return { shapes };
}

export const CIVIC_CHARTER: SceneKind<CivicCharterFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 485], dye: [0.95, 0.76, 0.42] },
  target: civicCharterTarget,
  puppets: civicCharterPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.consent - from.consent) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.consent) / 100),
};

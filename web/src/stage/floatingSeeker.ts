import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Ibn Sīnā Floating Person frame: suspending external sensation reveals self-awareness. */
export interface FloatingSeekerFrame extends StageFrame {
  veil: number;
}

export function floatingSeekerTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): FloatingSeekerFrame {
  if (params === null) {
    return { light: 0.48, veil: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.38 };
  }
  const veil = readPercent(params, "veil", slider, 55);
  const t = veil / 100;
  return {
    light: 0.5 + 0.48 * t,
    veil,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function floatingSeekerPuppets(frame: FloatingSeekerFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.veil / 100));
  const driftY = Math.sin(t * Math.PI) * 14;

  // Contemplative figure suspended peacefully in air.
  shapes.push({ role: "seeker-head", layer: "near", alpha: 1, points: disc(512, 224 - driftY, 28, 18) });
  shapes.push({
    role: "seeker-cloak",
    layer: "near",
    alpha: 1,
    points: [512, 254 - driftY, 576, 382 - driftY, 448, 382 - driftY],
  });
  // Outward sense plates drift away as the veil rises.
  const spread = t * 140;
  shapes.push({
    role: "sense-left",
    layer: "far",
    alpha: Math.max(0.12, 1 - t * 0.8),
    points: rect(315 - spread, 270, 62, 110),
  });
  shapes.push({
    role: "sense-right",
    layer: "far",
    alpha: Math.max(0.12, 1 - t * 0.8),
    points: rect(647 + spread, 270, 62, 110),
  });

  // Inner flame of immediate consciousness burns brighter as outer clamor fades.
  shapes.push({
    role: "inner-flame",
    layer: "dye",
    alpha: 0.45 + 0.55 * t,
    points: placed(almond(34 + t * 24, 18 + t * 10), 512, 308 - driftY, 1, -Math.PI / 2),
  });

  return { shapes };
}

export const FLOATING_SEEKER: SceneKind<FloatingSeekerFrame> = {
  look: { ground: "none", sway: 0.65, pivot: [512, 300], dye: [0.96, 0.82, 0.46] },
  target: floatingSeekerTarget,
  puppets: floatingSeekerPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.veil - from.veil) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.veil) / 100),
};

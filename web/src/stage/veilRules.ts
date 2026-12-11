import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, disc, rect } from "./puppet";

/** John Rawls Veil of Ignorance frame: fair rules written behind a curtain of impartiality. */
export interface VeilRulesFrame extends StageFrame {
  veil: number;
}

export function veilRulesTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): VeilRulesFrame {
  if (params === null) {
    return { light: 0.48, veil: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const veil = readPercent(params, "veil", slider, 60);
  const t = veil / 100;
  return {
    light: 0.5 + 0.46 * t,
    veil,
    zoom: 1 + 0.04 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function veilRulesPuppets(frame: VeilRulesFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.veil / 100));

  // Rich tower on left, cottage on right lifting as fairness rule strengthens.
  const floorLift = t * 72;
  shapes.push({ role: "ground", layer: "near", alpha: 1, points: rect(120, 444, 784, 24) });
  shapes.push({ role: "tall-house", layer: "near", alpha: 1, points: rect(230, 238, 120, 206) });
  shapes.push({ role: "low-cottage", layer: "near", alpha: 1, points: rect(664, 342 - floorLift, 130, 102 + floorLift) });

  // Theater veil descending above status badges.
  shapes.push({
    role: "curtain-veil",
    layer: "dye",
    alpha: 0.25 + 0.65 * t,
    points: rect(190, 118, 644, 65 + t * 115),
  });
  shapes.push({
    role: "charter-seal",
    layer: "dye",
    alpha: 0.5 + 0.5 * t,
    points: disc(512, 338, 34, 20),
  });

  return { shapes };
}

export const VEIL_RULES: SceneKind<VeilRulesFrame> = {
  look: { ground: "earth", sway: 0.35, pivot: [512, 466], dye: [0.88, 0.72, 0.42] },
  target: veilRulesTarget,
  puppets: veilRulesPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.veil - from.veil) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.veil) / 100),
};

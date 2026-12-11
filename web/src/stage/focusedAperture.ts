import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, arc, disc, placed, rect } from "./puppet";

/** Phenomenology frame: bracketing pre-made labels to meet raw lived experience directly. */
export interface FocusedApertureFrame extends StageFrame {
  presence: number;
}

export function focusedApertureTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): FocusedApertureFrame {
  if (params === null) {
    return { light: 0.45, presence: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const presence = readPercent(params, "presence", slider, 55);
  const t = presence / 100;
  return {
    light: 0.48 + 0.5 * t,
    presence,
    zoom: 1 + 0.08 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function focusedAperturePuppets(frame: FocusedApertureFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.presence / 100));

  // Everyday morning cup & wooden table in warm light.
  shapes.push({ role: "table-plank", layer: "near", alpha: 1, points: rect(240, 410, 544, 30) });
  shapes.push({ role: "cup-body", layer: "near", alpha: 1, points: [452, 330, 572, 330, 552, 410, 472, 410] });
  shapes.push({
    role: "cup-handle",
    layer: "near",
    alpha: 1,
    points: arc(566, 368, 28, 26, -1.2, 1.2, 10),
  });
  shapes.push({
    role: "steam-ribbon",
    layer: "dye",
    alpha: 0.3 + 0.7 * t,
    points: placed(almond(38 + t * 22, 14), 512, 262 - t * 18, 1, Math.PI / 2),
  });
  shapes.push({
    role: "sunbeam-halo",
    layer: "dye",
    alpha: 0.22 + 0.65 * t,
    points: disc(512, 320, 70 + 38 * t, 24),
  });

  // Hanging conceptual signboard brackets part away when bracketing habits.
  const open = t * 185;
  shapes.push({ role: "bracket-left", layer: "far", alpha: Math.max(0.15, 1 - t * 0.75), points: rect(280 - open, 200, 140, 96) });
  shapes.push({ role: "bracket-right", layer: "far", alpha: Math.max(0.15, 1 - t * 0.75), points: rect(604 + open, 200, 140, 96) });

  return { shapes };
}

export const FOCUSED_APERTURE: SceneKind<FocusedApertureFrame> = {
  look: { ground: "earth", sway: 0.4, pivot: [512, 440], dye: [0.96, 0.76, 0.4] },
  target: focusedApertureTarget,
  puppets: focusedAperturePuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.presence - from.presence) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.presence) / 100),
};

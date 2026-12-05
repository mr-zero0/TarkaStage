import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, placed, rect } from "./puppet";

/** Classical Skepticism (competing dogma pans leveling into tranquil epoche horizon) frame. */
export interface HorizonPoiseFrame extends StageFrame {
  /** 0 = fiercely tilting dogmas, 100 = poised suspension of hasty judgment. */
  poise: number;
}

export function horizonPoiseTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): HorizonPoiseFrame {
  if (params === null) {
    return { light: 0.48, poise: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const own = typeof params.poise === "number" ? params.poise : 25;
  const poise = Math.min(100, Math.max(0, slider ?? own));
  const t = poise / 100;
  return {
    light: 0.45 + 0.55 * t,
    poise,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function horizonPoisePuppets(frame: HorizonPoiseFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.poise / 100));
  const tilt = (1 - t) * 0.28;

  // Center bronze pivot column resting silently on the floor.
  shapes.push({ role: "pivot-stand", layer: "near", alpha: 1, points: rect(496, 232, 32, 238) });
  shapes.push({ role: "pivot-base", layer: "near", alpha: 1, points: rect(412, 464, 200, 26) });

  // Opposing scale crossbar leveling calmly across the horizon as epoche matures.
  shapes.push({
    role: "poise-bar",
    layer: "near",
    alpha: 1,
    points: placed(rect(-270, -10, 540, 20), 512, 240, 1, tilt),
  });

  // Left and right evenly matched weights suspended cleanly at either end.
  const drop = Math.sin(tilt) * 240;
  shapes.push({
    role: "weight-left",
    layer: "dye",
    alpha: 0.78,
    points: disc(262, 310 - drop, 38, 22),
  });
  shapes.push({
    role: "weight-right",
    layer: "dye",
    alpha: 0.78,
    points: disc(762, 310 + drop, 38, 22),
  });

  // Calm ataraxia moon halo rising above level center.
  shapes.push({
    role: "ataraxia-halo",
    layer: "dye",
    alpha: 0.25 + 0.72 * t,
    points: disc(512, 148, 36 + 18 * t, 28),
  });

  return { shapes };
}

export const HORIZON_POISE: SceneKind<HorizonPoiseFrame> = {
  look: { ground: "earth", sway: 0.5, pivot: [512, 464], dye: [0.94, 0.79, 0.49] },
  target: horizonPoiseTarget,
  puppets: horizonPoisePuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.poise - from.poise) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.poise) / 100),
};

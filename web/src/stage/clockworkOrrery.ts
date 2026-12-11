import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, disc, placed, rect } from "./puppet";

/** Deism frame: grand celestial orrery wound once and running on natural cosmic laws. */
export interface ClockworkOrreryFrame extends StageFrame {
  autonomy: number;
}

export function clockworkOrreryTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): ClockworkOrreryFrame {
  if (params === null) {
    return { light: 0.5, autonomy: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const autonomy = readPercent(params, "autonomy", slider, 50);
  const t = autonomy / 100;
  return {
    light: 0.5 + 0.46 * t,
    autonomy,
    zoom: 1 + 0.04 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function clockworkOrreryPuppets(frame: ClockworkOrreryFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.autonomy / 100));
  const angle = t * Math.PI * 1.4;

  shapes.push({ role: "orrery-base", layer: "near", alpha: 1, points: rect(370, 444, 284, 30) });
  shapes.push({ role: "orrery-stem", layer: "near", alpha: 1, points: rect(498, 250, 28, 196) });
  shapes.push({
    role: "outer-ring",
    layer: "near",
    alpha: 1,
    points: disc(512, 250, 146, 30),
    hole: { x: 512, y: 250, r: 124 },
  });
  shapes.push({
    role: "inner-gear",
    layer: "dye",
    alpha: 0.88,
    points: placed(rect(-74, -14, 148, 28), 512, 250, 1, angle),
  });
  shapes.push({ role: "sun-core", layer: "dye", alpha: 0.95, points: disc(512, 250, 32, 20) });

  // Orbiting worlds sustained cleanly by calibrated law.
  const worldX = 512 + Math.cos(angle) * 135;
  const worldY = 250 + Math.sin(angle) * 135;
  const moonX = 512 + Math.cos(angle + Math.PI) * 92;
  const moonY = 250 + Math.sin(angle + Math.PI) * 92;
  shapes.push({ role: "planet-a", layer: "near", alpha: 1, points: disc(worldX, worldY, 20, 16) });
  shapes.push({ role: "planet-b", layer: "dye", alpha: 0.9, points: disc(moonX, moonY, 14, 14) });

  // Winding key arm pulls away as cosmic autonomy reaches 100%.
  shapes.push({
    role: "winding-arm",
    layer: "far",
    alpha: Math.max(0.08, 1 - t * 0.85),
    points: rect(150 - t * 90, 236, 175, 20),
  });

  return { shapes };
}

export const CLOCKWORK_ORRERY: SceneKind<ClockworkOrreryFrame> = {
  look: { ground: "earth", sway: 0.35, pivot: [512, 466], dye: [0.95, 0.78, 0.42] },
  target: clockworkOrreryTarget,
  puppets: clockworkOrreryPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.autonomy - from.autonomy) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.autonomy) / 100),
};

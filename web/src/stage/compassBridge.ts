import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, arc, disc, placed, rect } from "./puppet";

/** Secular Humanism frame: people spanning an open chasm with shared lanterns. */
export interface CompassBridgeFrame extends StageFrame {
  care: number;
}

export function compassBridgeTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CompassBridgeFrame {
  if (params === null) {
    return { light: 0.45, care: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.4 };
  }
  const care = readPercent(params, "care", slider, 50);
  const t = care / 100;
  return {
    light: 0.48 + 0.5 * t,
    care,
    zoom: 1 + 0.04 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.42 - 0.1 * t,
  };
}

export function compassBridgePuppets(frame: CompassBridgeFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.care / 100));

  // Left and right piers under human builders.
  shapes.push({ role: "cliff-left", layer: "near", alpha: 1, points: rect(90, 390, 165, 130) });
  shapes.push({ role: "cliff-right", layer: "near", alpha: 1, points: rect(769, 390, 165, 130) });
  shapes.push({
    role: "arch-span",
    layer: "near",
    alpha: 0.45 + 0.55 * t,
    points: [...arc(512, 390, 290, 115, Math.PI, Math.PI * 2, 18), 795, 405, 229, 405],
  });

  // Two open-sky human silhouettes meeting near center.
  const offset = (1 - t) * 110;
  shapes.push({ role: "person-a-head", layer: "near", alpha: 1, points: disc(390 - offset, 285, 20, 16) });
  shapes.push({ role: "person-a-body", layer: "near", alpha: 1, points: rect(375 - offset, 308, 30, 82) });
  shapes.push({ role: "person-b-head", layer: "near", alpha: 1, points: disc(634 + offset, 285, 20, 16) });
  shapes.push({ role: "person-b-body", layer: "near", alpha: 1, points: rect(619 + offset, 308, 30, 82) });

  // Warm lanterns raised along the human bridge.
  for (let i = 0; i < 3; i += 1) {
    const lx = 360 + i * 152;
    const ly = 230 + (i === 1 ? -26 : 0) - t * 18;
    shapes.push({
      role: `lantern-${i}`,
      layer: "dye",
      alpha: 0.25 + 0.75 * t,
      points: placed(almond(18 + 8 * t, 28 + 10 * t), lx, ly, 1, Math.PI / 2),
    });
  }

  return { shapes };
}

export const COMPASS_BRIDGE: SceneKind<CompassBridgeFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 466], dye: [0.95, 0.72, 0.34] },
  target: compassBridgeTarget,
  puppets: compassBridgePuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.care - from.care) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.care) / 100),
};

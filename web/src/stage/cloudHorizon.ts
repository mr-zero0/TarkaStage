import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, cloud, disc, placed, rect } from "./puppet";

/** Agnosticism frame: brass astrolabe measuring the honest boundary of human sight. */
export interface CloudHorizonFrame extends StageFrame {
  sight: number;
}

export function cloudHorizonTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CloudHorizonFrame {
  if (params === null) {
    return { light: 0.45, sight: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.36, lampY: 0.36 };
  }
  const sight = readPercent(params, "sight", slider, 45);
  const t = sight / 100;
  return {
    light: 0.5 + 0.45 * t,
    sight,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.34 + 0.2 * t,
    lampY: 0.34,
  };
}

export function cloudHorizonPuppets(frame: CloudHorizonFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.sight / 100));

  // Brass astrolabe pedestal on a coastal cliff.
  shapes.push({ role: "cliff", layer: "near", alpha: 1, points: [80, 520, 210, 415, 390, 466, 440, 520] });
  shapes.push({ role: "stand", layer: "near", alpha: 1, points: rect(238, 300, 14, 155) });
  shapes.push({
    role: "astrolabe-ring",
    layer: "near",
    alpha: 1,
    points: disc(245, 250, 74, 24),
    hole: { x: 245, y: 250, r: 54 },
  });
  shapes.push({
    role: "pointer-arm",
    layer: "dye",
    alpha: 0.9,
    points: placed(rect(-6, -86, 12, 172), 245, 250, 1, -0.55 + t * 0.95),
  });

  // Known stars inside the clear near sky.
  const known = [
    [430, 165, 13],
    [515, 132, 16],
    [475, 228, 12],
  ];
  for (let i = 0; i < known.length; i += 1) {
    const [sx, sy, r] = known[i];
    shapes.push({
      role: `star-${i}`,
      layer: "dye",
      alpha: 0.35 + 0.65 * t,
      points: disc(sx, sy, r * (0.7 + 0.3 * t), 10),
    });
  }

  // Far horizon mist honestly stays veiled beyond human instruments.
  shapes.push({
    role: "horizon-veil",
    layer: "far",
    alpha: 0.52 + (1 - t) * 0.28,
    points: cloud(740, 225, 0.92),
  });
  shapes.push({
    role: "sight-marker",
    layer: "dye",
    alpha: 0.55 + 0.4 * t,
    points: placed(almond(56 + t * 44, 12), 510 + t * 70, 250, 1, 0),
  });
  shapes.push({ role: "earth-band", layer: "near", alpha: 0.85, points: rect(420, 446, 510, 22) });

  return { shapes };
}

export const CLOUD_HORIZON: SceneKind<CloudHorizonFrame> = {
  look: { ground: "water", sway: 0.55, pivot: [512, 466], dye: [0.68, 0.78, 0.92] },
  target: cloudHorizonTarget,
  puppets: cloudHorizonPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.sight - from.sight) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.sight) / 100),
};

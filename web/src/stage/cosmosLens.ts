import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Atheism & naturalism (telescope lens clearing mist to reveal clear measurable cosmos) frame. */
export interface CosmosLensFrame extends StageFrame {
  /** 0 = dense superstitious mist, 100 = crisp starry clarity. */
  clarity: number;
}

export function cosmosLensTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CosmosLensFrame {
  if (params === null) {
    return { light: 0.5, clarity: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.45, lampY: 0.36 };
  }
  const own = typeof params.clarity === "number" ? params.clarity : 25;
  const clarity = Math.min(100, Math.max(0, slider ?? own));
  const t = clarity / 100;
  return {
    light: 0.45 + 0.55 * t,
    clarity,
    zoom: 1 + 0.06 * t,
    camX: 512,
    camY: 320,
    lampX: 0.38 + 0.16 * t,
    lampY: 0.34,
  };
}

export function cosmosLensPuppets(frame: CosmosLensFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.clarity / 100));

  // Brass-and-leather spyglass mounted on a wooden hill tripod.
  shapes.push({
    role: "hill-base",
    layer: "near",
    alpha: 1,
    points: [90, 520, 220, 410, 410, 445, 480, 520],
  });
  shapes.push({
    role: "tripod-leg-a",
    layer: "near",
    alpha: 1,
    points: rect(248, 300, 12, 165),
  });
  shapes.push({
    role: "telescope-tube",
    layer: "near",
    alpha: 1,
    points: placed(rect(0, -18, 250, 36), 310, 290, 1, -0.34),
  });
  shapes.push({
    role: "telescope-lens",
    layer: "dye",
    alpha: 0.6 + 0.4 * t,
    points: disc(425, 248, 22, 20),
  });

  // Measurable constellation stars sharpen as foggy haze parts.
  const stars = [
    [560, 145, 16],
    [665, 195, 22],
    [775, 132, 18],
    [835, 235, 15],
    [710, 290, 19],
    [605, 245, 13],
  ];
  for (let i = 0; i < stars.length; i += 1) {
    const [sx, sy, r] = stars[i];
    shapes.push({
      role: `star-${i}`,
      layer: "dye",
      alpha: 0.25 + 0.75 * t,
      points: disc(sx, sy, r * (0.65 + 0.35 * t), 8),
    });
  }

  // Drifting mist clouds recede out of view as clarity rises.
  for (let i = 0; i < 3; i += 1) {
    shapes.push({
      role: `mist-${i}`,
      layer: "far",
      alpha: Math.max(0, (1 - t) * 0.75),
      points: placed(almond(180, 36), 580 + i * 115 + t * 90, 210 + (i % 2) * 70, 1, 0),
    });
  }

  return { shapes };
}

export const COSMOS_LENS: SceneKind<CosmosLensFrame> = {
  look: { ground: "earth", sway: 0.5, pivot: [512, 466], dye: [0.94, 0.78, 0.44] },
  target: cosmosLensTarget,
  puppets: cosmosLensPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.clarity - from.clarity) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.clarity) / 100),
};

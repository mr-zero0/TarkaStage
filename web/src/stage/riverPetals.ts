import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Siddhartha Gautama / Buddha (impermanence: blossoms and seasons flowing downstream) frame. */
export interface RiverPetalsFrame extends StageFrame {
  /** 0 = clinging in stillness, 100 = graceful flow through change. */
  flow: number;
}

export function riverPetalsTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): RiverPetalsFrame {
  if (params === null) {
    return {
      light: 0.48,
      flow: 15,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.45,
      lampY: 0.36,
    };
  }
  const own = typeof params.flow === "number" ? params.flow : 25;
  const flow = Math.min(100, Math.max(0, slider ?? own));
  const t = flow / 100;
  return {
    light: 0.5 + 0.5 * t,
    flow,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.36 + 0.28 * t,
    lampY: 0.35,
  };
}

export function riverPetalsPuppets(frame: RiverPetalsFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.flow / 100));

  // Riverbank branch leaning from the left bank.
  shapes.push({
    role: "branch",
    layer: "near",
    alpha: 1,
    points: [96, 390, 210, 260, 340, 198, 360, 214, 232, 286, 130, 420],
  });

  // Moon reflection & stone lantern on the far bank.
  shapes.push({
    role: "moon",
    layer: "dye",
    alpha: 0.5 + 0.45 * t,
    points: disc(720, 178, 36, 22),
  });
  shapes.push({
    role: "lantern-post",
    layer: "far",
    alpha: 0.55,
    points: rect(770, 290, 16, 150),
  });

  // Five lotus petals drifting across the water with changing flow.
  for (let i = 0; i < 5; i += 1) {
    const px = 210 + i * 110 + t * (160 - i * 14);
    const py = 408 + Math.sin(i * 1.4 + t * 4.5) * 14;
    const rot = -0.25 + 0.5 * Math.sin(i + t * 3.2);
    shapes.push({
      role: `petal-${i}`,
      layer: "dye",
      alpha: 0.5 + 0.45 * t,
      points: placed(almond(26, 11), px, py, 1, rot),
    });
  }

  return { shapes };
}

export const RIVER_PETALS: SceneKind<RiverPetalsFrame> = {
  look: { ground: "water", sway: 0.9, pivot: [512, 420], dye: [0.94, 0.72, 0.32] },
  target: riverPetalsTarget,
  puppets: riverPetalsPuppets,
  transitionMs: (from, to) => Math.max(800, Math.abs(to.flow - from.flow) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.flow) / 100),
};

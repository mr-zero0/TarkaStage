import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, limb, placed, rect } from "./puppet";

/** Daoism / Wu Wei (river stone, stiff post, bending bamboo) frame. */
export interface BambooFrame extends StageFrame {
  /** 0 = effortless yielding flow, 100 = rigid strain that splits the stiff post. */
  force: number;
  /** 0 = calm still air, 1 = rushing wind/current. */
  wind: number;
}

const BASE_Y = 448;
const LEAF = almond(26, 6.5);

export function bambooTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): BambooFrame {
  if (params === null) {
    return {
      light: 0.5,
      force: 20,
      wind: 0,
      zoom: 1,
      camX: 512,
      camY: 312,
      lampX: 0.54,
      lampY: 0.36,
    };
  }
  const own = typeof params.force === "number" ? params.force : 20;
  const force = Math.min(100, Math.max(0, slider ?? own));
  const wind = params.wind === true ? 1 : 0.15;
  const calm = 1 - force / 100;
  return {
    light: 0.56 + 0.44 * calm,
    force,
    wind,
    zoom: 1,
    camX: 512,
    camY: 310,
    lampX: 0.45 + 0.2 * calm,
    lampY: 0.38 - 0.06 * calm,
  };
}

export function bambooPuppets(frame: BambooFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = clamp01(frame.force / 100);
  const gust = easeInOut(clamp01(frame.wind));

  // River stepping stone rising from the water.
  shapes.push({
    role: "river-rock",
    layer: "near",
    alpha: 1,
    points: [244, 466, 266, 404, 336, 392, 392, 418, 412, 466],
  });

  // Left: rigid wooden post. Cracks apart when pushed at high force.
  const split = clamp01((t - 0.72) / 0.28);
  if (split <= 0.02) {
    shapes.push({
      role: "stiff-post",
      layer: "near",
      alpha: 1,
      points: placed(rect(-11, -210, 22, 210), 332, BASE_Y, 1, t * gust * 0.14),
    });
  } else {
    // Lower stump remains upright; upper half snaps off to the right.
    shapes.push({
      role: "stiff-stump",
      layer: "near",
      alpha: 1,
      points: rect(321, BASE_Y - 102, 22, 102),
    });
    shapes.push({
      role: "stiff-broken",
      layer: "near",
      alpha: 1,
      points: placed(rect(-11, -108, 22, 108), 336 + split * 28, BASE_Y - 98 + split * 14, 1, 0.45 + split * 0.72),
    });
  }

  // Right: segmented flexible bamboo stalk curving gracefully instead of snapping.
  const sway = (0.12 + 0.52 * (1 - t * 0.45)) * gust;
  const leanX = sway * 116;
  const nodes = 5;
  const spine: number[] = [];
  const widths: number[] = [];
  for (let i = 0; i <= nodes; i += 1) {
    const p = i / nodes;
    const x = 626 + leanX * p * p;
    const y = BASE_Y - 236 * p + sway * 18 * p * p;
    spine.push(x, y);
    widths.push(8.5 - p * 3.5);
  }
  shapes.push({ role: "bamboo-stalk", layer: "near", alpha: 1, points: limb(spine, widths) });

  // Bamboo leaves flowing softly on the dyed-leather channel.
  for (let node = 2; node <= nodes; node += 1) {
    const p = node / nodes;
    const nx = 626 + leanX * p * p;
    const ny = BASE_Y - 236 * p + sway * 18 * p * p;
    for (const [index, offset] of [-0.35, 0.25].entries()) {
      const angle = 0.25 + sway * 0.7 + offset;
      shapes.push({
        role: `bamboo-leaf-${node}-${index}`,
        layer: "dye",
        alpha: 0.75 + 0.25 * (1 - t),
        points: placed(LEAF, nx + 24, ny - 6 + index * 10, 0.85 + 0.25 * p, angle),
      });
    }
  }

  // Soft far wind ripples.
  if (gust > 0.2) {
    for (const y of [224, 286]) {
      shapes.push({
        role: `wind-${y}`,
        layer: "far",
        alpha: 0.35 * gust,
        points: limb([190, y, 360, y - 14 * gust, 530, y], [1.5, 2.2, 1.5]),
      });
    }
  }

  return { shapes };
}

export const BAMBOO: SceneKind<BambooFrame> = {
  look: { ground: "water", sway: 0.7, pivot: [626, 448], dye: [0.38, 0.72, 0.44] },
  target: bambooTarget,
  puppets: bambooPuppets,
  transitionMs: (from, to) => Math.max(900, Math.abs(to.force - from.force) * 18),
  readout: (frame, { percent }) => percent.format(Math.round(frame.force) / 100),
};

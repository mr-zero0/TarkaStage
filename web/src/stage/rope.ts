import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, limb, placed, rect, smooth } from "./puppet";

/** Advaita Vedanta (Rope and Snake) frame. */
export interface RopeFrame extends StageFrame {
  /** 0 = dim dusk fear, 100 = bright lamp revealing ordinary coiled rope. */
  clarity: number;
  /** 0 = relaxed rope, 1 = raised cobra illusion. */
  fear: number;
}

const GROUND = 460;

const TRAVELER = [
  disc(0, -104, 10, 18),
  rect(-4, -95, 8, 7),
  smooth([-11, -88, 0, -90, 11, -88, 14, -46, 0, -42, -14, -46]),
  limb([-5, -44, -7, -20, -8, 0], [6.5, 5.5, 4]),
  limb([6, -44, 8, -20, 10, 0], [6.5, 5.5, 4]),
];

export function ropeTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): RopeFrame {
  if (params === null) {
    return {
      light: 0.38,
      clarity: 10,
      fear: 1,
      zoom: 1,
      camX: 512,
      camY: 328,
      lampX: 0.68,
      lampY: 0.48,
    };
  }
  const own = typeof params.clarity === "number" ? params.clarity : 10;
  const clarity = Math.min(100, Math.max(0, slider ?? own));
  const t = clarity / 100;
  const fear = clamp01(1 - t * 1.15);
  return {
    light: 0.38 + 0.62 * t,
    clarity,
    fear,
    zoom: 1.04 - 0.04 * t,
    camX: 512 - 20 * t,
    camY: 326,
    lampX: 0.68 - 0.22 * t,
    lampY: 0.5 - 0.14 * t,
  };
}

export function ropePuppets(frame: RopeFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.clarity / 100));
  const threat = clamp01(1 - t);

  // Coiled base lying on the ground (constant reality underneath the illusion).
  shapes.push({
    role: "coil-base",
    layer: "near",
    alpha: 1,
    points: smooth([236, 456, 254, 434, 306, 428, 360, 436, 372, 456, 308, 460]),
  });
  shapes.push({
    role: "coil-inner",
    layer: "near",
    alpha: 1,
    points: smooth([256, 444, 278, 424, 326, 424, 344, 444, 302, 448]),
  });

  // Morphing tip: upright rearing cobra hood in dimness -> resting frayed rope end in light.
  const neckLift = threat * 92;
  const neckX = 352 + threat * 26 - t * 20;
  shapes.push({
    role: "snake-or-rope",
    layer: "near",
    alpha: 1,
    points: limb(
      [340, 442, 356, 442 - neckLift * 0.45, neckX, 446 - neckLift],
      [7, 6 + threat * 3, 5 + threat * 6],
    ),
  });

  if (threat > 0.25) {
    // Hooded cobra head & soft shadow looming on the ground behind it.
    shapes.push({
      role: "hood",
      layer: "near",
      alpha: threat,
      points: placed(almond(26 * threat, 13 * threat), neckX + 4, 444 - neckLift, 1, -0.35),
    });
    shapes.push({
      role: "fear-shadow",
      layer: "far",
      alpha: threat * 0.65,
      points: placed(almond(46, 22), neckX - 18, 434 - neckLift * 1.15, 1, -0.45),
    });
  }

  if (t > 0.45) {
    // Frayed rope strands visible once the lamp is bright.
    const fray = clamp01((t - 0.45) / 0.55);
    for (const tilt of [-0.25, 0, 0.25]) {
      shapes.push({
        role: `rope-fray-${tilt}`,
        layer: "dye",
        alpha: fray,
        points: placed(rect(0, -1.5, 22 * fray, 3), 374, 448, 1, tilt),
      });
    }
  }

  // Traveler on the right stepping slightly closer as they raise the hand lantern.
  const travelerX = 682 - t * 76;
  const armReach = -36 - t * 18;
  const armY = -72 - t * 26;
  for (const part of TRAVELER) {
    shapes.push({
      role: "traveler",
      layer: "near",
      alpha: 1,
      points: part.map((v, idx) => (idx % 2 === 0 ? travelerX - v : GROUND + v)),
    });
  }
  shapes.push({
    role: "traveler-arm",
    layer: "near",
    alpha: 1,
    points: placed(limb([0, -80, armReach * 0.5, armY - 4, armReach, armY], [5.5, 4.5, 4]), travelerX, GROUND),
  });

  // Hand lantern held out by the traveler.
  const lanternX = travelerX + armReach;
  const lanternY = GROUND + armY + 18;
  shapes.push({
    role: "lantern-cord",
    layer: "near",
    alpha: 1,
    points: rect(lanternX - 1.5, GROUND + armY, 3, 16),
  });
  shapes.push({
    role: "lantern-glass",
    layer: "dye",
    alpha: 0.45 + 0.55 * t,
    points: disc(lanternX, lanternY + 6, 11 + 6 * t, 18),
  });
  shapes.push({
    role: "lantern-cap",
    layer: "near",
    alpha: 1,
    points: rect(lanternX - 10, lanternY - 6, 20, 4),
  });

  return { shapes };
}

export const ROPE: SceneKind<RopeFrame> = {
  look: { ground: "earth", sway: 0.6, pivot: [512, 460], dye: [0.94, 0.58, 0.18] },
  target: ropeTarget,
  puppets: ropePuppets,
  transitionMs: (from, to) => Math.max(900, Math.abs(to.clarity - from.clarity) * 18),
  readout: (frame, { percent }) => percent.format(Math.round(frame.clarity) / 100),
};

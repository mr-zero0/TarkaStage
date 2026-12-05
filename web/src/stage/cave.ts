import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, placed, rect, smooth } from "./puppet";

/** Plato's Cave frame. */
export interface CaveFrame extends StageFrame {
  /** 0 = deep shadow inside the cave, 100 = bright outside sun. */
  daylight: number;
  /** 0 = all watchers sit facing the stone wall, 1 = one turns and walks toward the exit. */
  freed: number;
  /** 0 = facing out toward daylight, 1 = turning back to share with others. */
  turningBack: number;
}

const GROUND = 460;

const CAVE_ARCH = [
  112, 460, 112, 130, 520, 128, 560, 168, 530, 210, 566, 260, 514, 300, 494, 460, 456, 460, 466,
  304, 430, 240, 355, 198, 224, 212, 174, 290, 174, 460,
];

const SEATED_WATCHER = [
  disc(0, -54, 10, 18),
  smooth([-9, -42, 4, -44, 10, -24, 14, -6, -8, -4, -12, -22]),
  limb([6, -24, 20, -24, 20, -4], [5, 4.5, 4]),
];

const STANDING_FIGURE = [
  disc(0, -104, 10, 18),
  rect(-4, -95, 8, 7),
  smooth([-10, -88, 0, -90, 10, -88, 12, -52, 0, -48, -12, -52]),
  limb([-5, -50, -7, -24, -8, 0], [6.5, 5.5, 4]),
  limb([5, -50, 9, -24, 11, 0], [6.5, 5.5, 4]),
  limb([6, -82, 20, -68, 32, -62], [5, 4.5, 4]),
];

const BIRD_PUPPET = [
  [-18, 0, 0, -14, 22, -4, 0, 8],
  [-4, -6, -28, -26, -8, -18],
  [2, 2, 2, 110, -2, 110, -2, 2],
];

const VESSEL_PUPPET = [
  disc(0, -14, 14, 18),
  rect(-6, -34, 12, 10),
  rect(-10, -38, 20, 5),
  rect(-2, 0, 4, 100),
];

export function caveTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CaveFrame {
  if (params === null) {
    return {
      light: 0.44,
      daylight: 0,
      freed: 0,
      turningBack: 0,
      zoom: 1,
      camX: 500,
      camY: 320,
      lampX: 0.34,
      lampY: 0.48,
    };
  }
  const ownDaylight = typeof params.daylight === "number" ? params.daylight : 0;
  const daylight = Math.min(100, Math.max(0, slider ?? ownDaylight));
  const freed = params.freed === true || daylight > 35 ? 1 : 0;
  const turningBack = params.return_inside === true || params.stance === "share" ? 1 : 0;
  const t = daylight / 100;
  return {
    light: 0.42 + 0.58 * t,
    daylight,
    freed,
    turningBack,
    zoom: freed && t > 0.6 ? 0.96 : 1.04,
    camX: 460 + 80 * t,
    camY: 318,
    lampX: 0.34 + 0.42 * t,
    lampY: 0.46 - 0.14 * t,
  };
}

export function cavePuppets(frame: CaveFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = clamp01(frame.daylight / 100);
  const freed = easeInOut(clamp01(frame.freed));
  const back = easeInOut(clamp01(frame.turningBack));

  // Cave rock arch and stone wall on the left.
  shapes.push({ role: "cave-arch", layer: "near", alpha: 1, points: CAVE_ARCH });

  // Fire brazier behind the watchers, inside the cave.
  const fireScale = 0.75 + 0.45 * (1 - t * 0.4);
  shapes.push({
    role: "fire",
    layer: "dye",
    alpha: 0.9,
    points: placed(
      smooth([-18, 0, -24, -18, -8, -42, 0, -56, 12, -38, 24, -16, 16, 0]),
      392,
      GROUND - 8,
      fireScale,
    ),
  });

  // Wooden puppets held behind the watchers and their huge soft shadows on the cave wall.
  for (const part of BIRD_PUPPET) {
    shapes.push({ role: "puppet-prop", layer: "near", alpha: 0.92, points: placed(part, 354, 342, 0.9) });
    shapes.push({
      role: "wall-shadow",
      layer: "far",
      alpha: 0.85 * (1 - t * 0.45),
      points: placed(part, 206, 286, 1.55),
    });
  }
  for (const part of VESSEL_PUPPET) {
    shapes.push({ role: "puppet-prop", layer: "near", alpha: 0.92, points: placed(part, 428, 356, 0.9) });
    shapes.push({
      role: "wall-shadow",
      layer: "far",
      alpha: 0.78 * (1 - t * 0.45),
      points: placed(part, 248, 320, 1.35),
    });
  }

  // Two watchers stay seated facing the left cave wall.
  for (const [index, x] of [258, 294].entries()) {
    for (const part of SEATED_WATCHER) {
      shapes.push({
        role: `watcher-${index}`,
        layer: "near",
        alpha: 1,
        points: placed(part, x, GROUND, -1),
      });
    }
  }

  // Third watcher either sits on the ledge or walks out into the sunlight.
  if (freed < 0.15) {
    for (const part of SEATED_WATCHER) {
      shapes.push({
        role: "seeker",
        layer: "near",
        alpha: 1,
        points: placed(part, 330, GROUND, -1),
      });
    }
  } else {
    const walkerX = 330 + freed * (320 + t * 140) - back * 140;
    const facing = back > 0.5 ? -1 : 1;
    for (const part of STANDING_FIGURE) {
      shapes.push({
        role: "seeker",
        layer: "near",
        alpha: 1,
        points: part.map((v, idx) => (idx % 2 === 0 ? walkerX + v * facing : GROUND + v)),
      });
    }
  }

  // Sunlit tree outside the cave, emerging softly as daylight grows.
  if (t > 0.25) {
    const outside = clamp01((t - 0.25) / 0.75);
    shapes.push({
      role: "outside-sun",
      layer: "dye",
      alpha: outside * 0.85,
      points: disc(790, 178, 38 * outside, 24),
    });
    shapes.push({
      role: "outside-trunk",
      layer: "near",
      alpha: outside,
      points: rect(726, GROUND - 120 * outside, 12, 120 * outside),
    });
    shapes.push({
      role: "outside-crown",
      layer: "far",
      alpha: outside,
      points: disc(732, GROUND - 138 * outside, 46 * outside, 22),
    });
  }

  return { shapes };
}

export const CAVE: SceneKind<CaveFrame> = {
  look: { ground: "earth", sway: 0.65, pivot: [512, 460], dye: [0.94, 0.68, 0.24] },
  target: caveTarget,
  puppets: cavePuppets,
  transitionMs: (from, to) =>
    from.freed !== to.freed ? 2200 : Math.max(900, Math.abs(to.daylight - from.daylight) * 18),
  readout: (frame, { percent }) => percent.format(Math.round(frame.daylight) / 100),
};

import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, placed, rect, smooth } from "./puppet";

/** Utilitarianism / Split-Track frame. */
export interface TracksFrame extends StageFrame {
  /** 0 = main track (five workers), 1 = side track (one worker). */
  switched: number;
  /** Progress of the cart along the rail, 0 to 100. */
  carPos: number;
}

const WORKER = [
  disc(0, -44, 6, 14),
  smooth([-6, -37, 6, -37, 7, -14, -7, -14]),
  rect(-5, -14, 4, 14),
  rect(1, -14, 4, 14),
];

export function tracksTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): TracksFrame {
  if (params === null) {
    return {
      light: 0.5,
      switched: 0,
      carPos: 15,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.45,
      lampY: 0.38,
    };
  }
  const ownPos = typeof params.car_pos === "number" ? params.car_pos : 20;
  const carPos = Math.min(100, Math.max(0, slider ?? ownPos));
  const switched = params.switched === true ? 1 : 0;
  return {
    light: 0.85,
    switched,
    carPos,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.35 + (carPos / 100) * 0.28,
    lampY: 0.38,
  };
}

function trackY(x: number, switched: number): number {
  if (x <= 420) {
    return 338;
  }
  const t = clamp01((x - 420) / 380);
  // Main track slopes slightly up-center (y=338..320); side branch drops to lower rail (y=414).
  const mainY = 338 - 18 * t;
  const sideY = 338 + 78 * t;
  return mainY + (sideY - mainY) * switched;
}

export function tracksPuppets(frame: TracksFrame): PuppetList {
  const shapes: Shape[] = [];
  const switched = easeInOut(clamp01(frame.switched));
  const progress = clamp01(frame.carPos / 100);

  // Main horizontal track and diverging side track.
  shapes.push({
    role: "main-rail",
    layer: "near",
    alpha: 1,
    points: limb([150, 344, 420, 344, 830, 326], [5, 5, 5]),
  });
  shapes.push({
    role: "side-rail",
    layer: "near",
    alpha: 1,
    points: limb([420, 344, 620, 386, 830, 424], [5, 5, 5]),
  });

  // Switch lever near the fork.
  shapes.push({ role: "lever-base", layer: "near", alpha: 1, points: rect(406, 350, 28, 22) });
  shapes.push({
    role: "lever-arm",
    layer: "dye",
    alpha: 0.95,
    points: placed(rect(-4, -56, 8, 56), 420, 352, 1, switched * 0.7 - 0.35),
  });

  // Five workers on the main rail, one worker on the side branch.
  for (const [index, wx] of [668, 700, 732, 764, 796].entries()) {
    const wy = trackY(wx, 0);
    for (const part of WORKER) {
      shapes.push({
        role: `main-worker-${index}`,
        layer: "near",
        alpha: 1,
        points: placed(part, wx, wy),
      });
    }
  }
  const sideY = trackY(742, 1);
  for (const part of WORKER) {
    shapes.push({
      role: "side-worker",
      layer: "near",
      alpha: 1,
      points: placed(part, 742, sideY),
    });
  }

  // Runaway cart rolling smoothly along the chosen path.
  const carX = 200 + progress * 440;
  const carY = trackY(carX, switched);
  const nextY = trackY(carX + 12, switched);
  const slope = Math.atan2(nextY - carY, 12);
  shapes.push({
    role: "cart-body",
    layer: "near",
    alpha: 1,
    points: placed(rect(-32, -34, 64, 24), carX, carY, 1, slope),
  });
  for (const wheelX of [-18, 18]) {
    shapes.push({
      role: `wheel-${wheelX}`,
      layer: "near",
      alpha: 1,
      points: disc(carX + wheelX * Math.cos(slope), carY - 6 + wheelX * Math.sin(slope), 8, 14),
    });
  }
  shapes.push({
    role: "cart-lamp",
    layer: "dye",
    alpha: 0.95,
    points: disc(carX + 32 * Math.cos(slope), carY - 22 + 32 * Math.sin(slope), 9, 14),
  });

  return { shapes };
}

export const TRACKS: SceneKind<TracksFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 460], dye: [0.92, 0.34, 0.2] },
  target: tracksTarget,
  puppets: tracksPuppets,
  transitionMs: (from, to) =>
    from.switched !== to.switched
      ? 1400
      : Math.max(850, Math.abs(to.carPos - from.carPos) * 16),
  readout: (frame, { percent }) => percent.format(Math.round(frame.carPos) / 100),
};

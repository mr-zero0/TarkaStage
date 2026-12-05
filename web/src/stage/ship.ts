import type { SceneKind } from "./kind";
import { type Frame, clamp01, easeOut } from "./motion";
import { type PuppetList, type Shape, WORLD, moved, rect } from "./puppet";

export { type Layer, type PuppetList, type Shape, WORLD } from "./puppet";

export const PLANKS = 30;

const COLUMNS = 10;
const HULL = { x: 252, y: 330, plankW: 52, plankH: 32 };
const SEAM = 1.5;
const HULL_OUTLINE = [
  252, 330, 772, 330, 748, 372, 716, 404, 660, 422, 512, 430, 364, 422, 308, 404, 276, 372,
];
const MAST = [506, 150, 518, 150, 518, 330, 506, 330];
const MAIN_SAIL = [526, 166, 696, 316, 526, 316];
const FORE_SAIL = [498, 182, 372, 316, 498, 316];
const FLAG = [518, 150, 562, 161, 518, 172];
const RODS = [
  [392, 424, 398, 424, 398, 720, 392, 720],
  [640, 424, 646, 424, 646, 720, 640, 720],
];
/** How far below its place the ship waits before it enters: enough to hide the mast top. */
const BELOW_SCREEN = 520;
const SECOND = { x: 64, y: 252, scale: 0.5 };
const REST_CAMERA = { camX: 512, camY: 330 };

/** Spreads the swaps across the hull; the offset makes a mid-hull plank go first. */
export const replacementRank = (slot: number): number => (slot * 7 + 22) % PLANKS;

const FIRST_SLOT = Array.from({ length: PLANKS }, (_value, slot) => slot).find(
  (slot) => replacementRank(slot) === 0,
) as number;

const plankBox = (slot: number): { x: number; y: number } => ({
  x: HULL.x + (slot % COLUMNS) * HULL.plankW,
  y: HULL.y + Math.floor(slot / COLUMNS) * HULL.plankH,
});

/** Maps a polygon of the first ship onto the smaller second ship. */
function onSecondShip(points: number[]): number[] {
  return points.map((value, index) =>
    index % 2 === 0
      ? SECOND.x + (value - HULL.x) * SECOND.scale
      : SECOND.y + (value - HULL.y) * SECOND.scale,
  );
}

/** The Ship scene's frame, with how near the second ship stands to the cloth. */
export interface ShipFrame extends Frame {
  /** 0 = far from the cloth, a soft shadow. 1 = up against it, a sharp one. */
  closer: number;
}

export function shipTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): ShipFrame {
  if (params === null) {
    return { light: 0.45, enter: 0, newPlanks: 0, second: 0, closer: 0, zoom: 1, ...REST_CAMERA };
  }
  const own = typeof params.new_planks === "number" ? params.new_planks : 0;
  const newPlanks = Math.min(PLANKS, Math.max(0, slider ?? own));
  const rest: ShipFrame = {
    light: 1,
    enter: 1,
    newPlanks,
    second: 0,
    closer: 0,
    zoom: 1,
    ...REST_CAMERA,
  };
  if (params.second_ship === true) {
    const two = { ...rest, second: 1 };
    // The reader's answer to the closing question says which ship the lamp and camera turn to.
    if (params.look_at === "repaired") {
      return { ...two, zoom: 1.12, camY: 336 };
    }
    if (params.look_at === "rebuilt") {
      return { ...two, closer: 1, zoom: 1.8, camX: 194, camY: 236 };
    }
    if (params.look_at === "both") {
      return { ...two, closer: 1, zoom: 0.95, camX: 420, camY: 300 };
    }
    return { ...two, zoom: 0.9, camX: 440, camY: 318 };
  }
  if (newPlanks === 1 && slider === null) {
    const box = plankBox(FIRST_SLOT);
    return {
      ...rest,
      zoom: 1.9,
      camX: box.x + HULL.plankW / 2,
      camY: box.y + HULL.plankH / 2,
    };
  }
  if (newPlanks > 1 || slider !== null) {
    return { ...rest, zoom: 1.12, camY: 336 };
  }
  return rest;
}

export function transitionMs(from: Frame, to: Frame): number {
  if (from.second !== to.second) {
    return 3400;
  }
  if (from.enter !== to.enter) {
    return 2600;
  }
  return Math.min(3000, 1300 + Math.abs(to.newPlanks - from.newPlanks) * 60);
}

export function shipPuppets(frame: ShipFrame): PuppetList {
  const shapes: Shape[] = [];
  const drop = (1 - easeOut(clamp01(frame.enter))) * BELOW_SCREEN;
  const place = (points: number[]): number[] => moved(points, 0, drop);
  const hull = place(HULL_OUTLINE);

  for (const rod of RODS) {
    shapes.push({ role: "rod", layer: "near", alpha: 1, points: place(rod) });
  }
  shapes.push({ role: "mast", layer: "near", alpha: 1, points: place(MAST) });
  shapes.push({ role: "sail", layer: "near", alpha: 1, points: place(MAIN_SAIL) });
  shapes.push({ role: "sail", layer: "near", alpha: 1, points: place(FORE_SAIL) });
  shapes.push({ role: "flag", layer: "near", alpha: 1, points: place(FLAG) });

  for (let slot = 0; slot < PLANKS; slot += 1) {
    const swap = clamp01(frame.newPlanks - replacementRank(slot));
    const box = plankBox(slot);
    const body = rect(
      box.x + SEAM,
      box.y + SEAM,
      HULL.plankW - 2 * SEAM,
      HULL.plankH - 2 * SEAM,
    );
    if (swap === 0) {
      shapes.push({ role: "plank-old", layer: "near", alpha: 1, points: place(body), clip: hull });
    } else if (swap < 0.5) {
      // First half of a swap: the old plank tips out and falls away, leaving a gap of light.
      const fall = swap / 0.5;
      shapes.push({
        role: "plank-leaving",
        layer: "near",
        alpha: 1 - fall,
        points: place(moved(body, 0, fall * 110, fall * 0.6)),
      });
    } else {
      // Second half: the new plank slides down into the gap.
      const arrive = (swap - 0.5) / 0.5;
      const lift = (arrive - 1) * 46;
      shapes.push({
        role: "plank-new",
        layer: "dye",
        alpha: arrive,
        points: place(moved(body, 0, lift)),
        hole: {
          x: box.x + HULL.plankW / 2,
          y: box.y + HULL.plankH / 2 + lift + drop,
          r: 4,
        },
        clip: hull,
      });
    }
  }

  if (frame.second > 0) {
    const secondHull = onSecondShip(HULL_OUTLINE);
    const closer = clamp01(frame.closer);
    // Brought up to the cloth, the second ship's soft shadow turns sharp.
    const onSecond = (role: string, alpha: number, points: number[], clip?: number[]): void => {
      const cut = clip ? { clip } : {};
      if (closer < 1) {
        shapes.push({ role, layer: "far", alpha: alpha * (1 - closer), points, ...cut });
      }
      if (closer > 0) {
        shapes.push({ role, layer: "near", alpha: alpha * closer, points, ...cut });
      }
    };
    for (let slot = 0; slot < PLANKS; slot += 1) {
      const rank = replacementRank(slot);
      const flight = clamp01(frame.second * 1.5 - (rank / PLANKS) * 0.5);
      if (flight <= 0) {
        continue;
      }
      const landed = easeOut(flight);
      const box = plankBox(slot);
      const target = onSecondShip(
        rect(box.x + SEAM, box.y + SEAM, HULL.plankW - 2 * SEAM, HULL.plankH - 2 * SEAM),
      );
      onSecond(
        "second-plank",
        Math.min(1, flight * 3),
        moved(
          target,
          (1 - landed) * ((rank % 5) - 2) * 24,
          (1 - landed) * (WORLD.height - SECOND.y),
          (1 - landed) * 1.1,
        ),
        landed === 1 ? secondHull : undefined,
      );
    }
    const rigging = clamp01((frame.second - 0.7) / 0.3);
    if (rigging > 0) {
      onSecond("second-mast", rigging, onSecondShip(MAST));
      for (const sail of [MAIN_SAIL, FORE_SAIL]) {
        onSecond("second-sail", rigging, onSecondShip(sail));
      }
    }
  }

  return { shapes };
}

export const SHIP: SceneKind<ShipFrame> = {
  look: { ground: "water", sway: 1, pivot: [512, 430], dye: [0.86, 0.27, 0.16] },
  target: shipTarget,
  puppets: shipPuppets,
  transitionMs,
  readout: (frame, { numbers, max }) =>
    `${numbers.format(Math.round(frame.newPlanks))} / ${numbers.format(max)}`,
};

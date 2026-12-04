import { type Frame, clamp01, easeOut } from "./motion";

export const WORLD = { width: 1024, height: 640 };
export const PLANKS = 30;

/** near: opaque puppet close to the cloth. far: puppet further back, softer. dye: translucent red leather. */
export type Layer = "near" | "far" | "dye";

export interface Shape {
  role: string;
  layer: Layer;
  alpha: number;
  /** Polygon as x, y pairs in world units. */
  points: number[];
  /** A round hole the light passes through. */
  hole?: { x: number; y: number; r: number };
  /** Polygon the shape is cut to, for planks that follow the hull's curve. */
  clip?: number[];
}

export interface PuppetList {
  shapes: Shape[];
}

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

const rect = (x: number, y: number, w: number, h: number): number[] => [
  x,
  y,
  x + w,
  y,
  x + w,
  y + h,
  x,
  y + h,
];

/** Turns the polygon about its own centre, then shifts it. */
function moved(points: number[], dx: number, dy: number, angle = 0): number[] {
  const count = points.length / 2;
  let centreX = 0;
  let centreY = 0;
  for (let index = 0; index < points.length; index += 2) {
    centreX += points[index] / count;
    centreY += points[index + 1] / count;
  }
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const result: number[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const x = points[index] - centreX;
    const y = points[index + 1] - centreY;
    result.push(centreX + x * cos - y * sin + dx, centreY + x * sin + y * cos + dy);
  }
  return result;
}

/** Maps a polygon of the first ship onto the smaller second ship. */
function onSecondShip(points: number[]): number[] {
  return points.map((value, index) =>
    index % 2 === 0
      ? SECOND.x + (value - HULL.x) * SECOND.scale
      : SECOND.y + (value - HULL.y) * SECOND.scale,
  );
}

export function shipTarget(params: Record<string, unknown> | null, slider: number | null): Frame {
  if (params === null) {
    return { light: 0.45, enter: 0, newPlanks: 0, second: 0, zoom: 1, ...REST_CAMERA };
  }
  const own = typeof params.new_planks === "number" ? params.new_planks : 0;
  const newPlanks = Math.min(PLANKS, Math.max(0, slider ?? own));
  const rest: Frame = { light: 1, enter: 1, newPlanks, second: 0, zoom: 1, ...REST_CAMERA };
  if (params.second_ship === true) {
    return { ...rest, second: 1, zoom: 0.9, camX: 440, camY: 318 };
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

export function shipPuppets(frame: Frame): PuppetList {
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
      shapes.push({
        role: "second-plank",
        layer: "far",
        alpha: Math.min(1, flight * 3),
        points: moved(
          target,
          (1 - landed) * ((rank % 5) - 2) * 24,
          (1 - landed) * (WORLD.height - SECOND.y),
          (1 - landed) * 1.1,
        ),
        clip: landed === 1 ? secondHull : undefined,
      });
    }
    const rigging = clamp01((frame.second - 0.7) / 0.3);
    if (rigging > 0) {
      shapes.push({ role: "second-mast", layer: "far", alpha: rigging, points: onSecondShip(MAST) });
      for (const sail of [MAIN_SAIL, FORE_SAIL]) {
        shapes.push({
          role: "second-sail",
          layer: "far",
          alpha: rigging,
          points: onSecondShip(sail),
        });
      }
    }
  }

  return { shapes };
}

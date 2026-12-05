import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, easeOut } from "./motion";
import {
  type PuppetList,
  type Shape,
  WORLD,
  almond,
  arc,
  cloud,
  disc,
  limb,
  placed,
  rect,
  smooth,
} from "./puppet";

/** The Stoic Control scene's frame. */
export interface PilesFrame extends StageFrame {
  /** 0 = the worries have not appeared, 1 = in place. */
  enter: number;
  /** How many of the six worries are sorted: the first three into the hand, the rest onto the cloud. */
  sorted: number;
  /** Share of effort spent on what is up to you, 0 to 1. */
  effort: number;
  /** How strongly that effort shows, 0 to 1. Zero in scenes that do not weigh effort. */
  glow: number;
}

interface Part {
  points: number[];
  hole?: { x: number; y: number; r: number };
}

/** One worry: a small leather cut-out, drawn around its own centre. */
interface Worry {
  name: string;
  parts: Part[];
  /** How far below its centre the cut-out reaches: the edge it stands on. */
  foot: number;
  /** Where it lies before it is sorted. */
  pile: { x: number; y: number; tilt: number };
}

const TAU = Math.PI * 2;

function heart(size: number): number[] {
  const steps = 40;
  const points: number[] = [];
  for (let step = 0; step < steps; step += 1) {
    const t = (step / steps) * TAU;
    const up = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    points.push(16 * Math.sin(t) ** 3 * size, -(up + 2.55) * size);
  }
  return points;
}

/** A speech bubble: an oval whose edge runs out to a tail between two angles. */
const bubble = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tail: { from: number; to: number; x: number; y: number },
): number[] => [...arc(cx, cy, rx, ry, tail.to, tail.from + TAU, 22), tail.x, tail.y];

/** A finger of the small raised hand: a bar that leans out from its root. */
const finger = (root: number, length: number, lean: number): Part => ({
  points: placed(rect(-4, -length, 8, length + 3), root, 6, 1, lean),
});

// The first three are up to you (your opinions, choices and actions); the last three are not
// (your body's health, your belongings, what people say about you).
const WORRIES: Worry[] = [
  {
    name: "eye",
    parts: [
      { points: almond(36, 22), hole: { x: 0, y: 0, r: 11 } },
      { points: disc(0, 0, 4.5, 12) },
    ],
    foot: 22,
    pile: { x: 541, y: 205, tilt: 0.1 },
  },
  {
    name: "signpost",
    parts: [
      { points: rect(-3.5, -36, 7, 72) },
      { points: [-10, -32, 22, -32, 36, -22, 22, -12, -10, -12] },
      { points: [10, -4, -22, -4, -36, 6, -22, 16, 10, 16] },
    ],
    foot: 36,
    pile: { x: 455, y: 284, tilt: 0.12 },
  },
  {
    name: "hand",
    parts: [
      { points: [-18, 4, 18, 4, 18, 26, 10, 36, -10, 36, -18, 26] },
      finger(-13.5, 30, -0.2),
      finger(-4.5, 38, -0.07),
      finger(4.5, 36, 0.07),
      finger(13.5, 28, 0.2),
      { points: placed(rect(-4.5, -22, 9, 25), -14, 24, 1, -0.95) },
    ],
    foot: 36,
    pile: { x: 627, y: 281, tilt: -0.16 },
  },
  {
    name: "heart",
    parts: [{ points: heart(2.25) }],
    foot: 32.5,
    pile: { x: 450, y: 196, tilt: -0.14 },
  },
  {
    name: "house",
    parts: [
      {
        points: [
          -36, -2, 0, -36, 15, -21.8, 15, -33, 24, -33, 24, -13.3, 36, -2, 27, -2, 27, 36, -27, 36,
          -27, -2,
        ],
        hole: { x: 0, y: 14, r: 8 },
      },
    ],
    foot: 36,
    pile: { x: 538, y: 287, tilt: -0.1 },
  },
  {
    name: "speech",
    parts: [
      { points: bubble(-7, 9, 27, 19, { from: 0.6 * Math.PI, to: 0.78 * Math.PI, x: -28, y: 36 }) },
      { points: bubble(19, -22, 16, 12, { from: 0.22 * Math.PI, to: 0.42 * Math.PI, x: 35, y: -3 }) },
    ],
    foot: 36,
    pile: { x: 630, y: 194, tilt: 0.12 },
  },
];

const MINE = 3;

/** The open hand, seen from the side and drawn around the middle of its palm: wrist to the left. */
const HAND = { x: 322, y: 396 };
const HAND_PARTS = [
  // The palm and wrist.
  smooth([
    -181, 8, -150, 6, -110, 6, -60, 8, 0, 9, 60, 8, 112, 4, 128, 14, 126, 34, 100, 44, 30, 50, -60,
    50, -130, 48, -181, 46,
  ]),
  // The thumb leans away from the palm; the fingers fan out and curl up, so light shows between them.
  limb([-126, 22, -140, -10, -155, -40, -165, -62], [15, 14, 12, 9]),
  limb([96, 14, 140, 4, 172, -18, 190, -46], [11, 10, 9, 7]),
  limb([96, 24, 144, 22, 182, 8, 206, -14], [11, 10, 9, 7]),
  limb([96, 36, 140, 40, 176, 34, 200, 20], [10, 9, 8, 6.5]),
];
const CUFF = rect(-214, -8, 26, 66);
/** The hand waits this far below its place, behind the earth. */
const HAND_DROP = 170;
const HAND_SLOTS = [
  { x: -61, y: 6 },
  { x: 29, y: 6 },
  { x: 119, y: 6 },
];

/** The middle of the cloud's top. */
const CLOUD = { x: 735, y: 190 };
/** Where a worry's foot rests on the cloud's uneven top. */
const CLOUD_SLOTS = [
  { x: -96, y: -1 },
  { x: 0, y: -41 },
  { x: 96, y: -17 },
];

/** A holder is in place this far into `sorted`, before the first worry reaches it. */
const HOLDER_LEAD = 0.8;
const FLIGHT_START = 0.5;
/** Each worry sets off this long after the one before; a flight lasts one unit of `sorted`. */
const FLIGHT_GAP = 0.75;
const ARC = 50;
/** How much of a cloud worry's shadow is thrown from further back. */
const HAZE = 0.45;
const GLOW_RADIUS = 50;

/** The whole stage: the hand's cuff and the cloud's far end both just inside a phone's screen. */
const WIDE = { zoom: 1, camX: 502, camY: 290 };

export function pilesTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): PilesFrame {
  const even = { effort: 0.5, glow: 0, lampX: 0.5, lampY: 0.44 };
  if (params === null) {
    return { light: 0.45, enter: 0, sorted: 0, ...WIDE, ...even };
  }
  const sorted = Math.min(6, Math.max(0, typeof params.sorted === "number" ? params.sorted : 0));
  const rest = { light: 1, enter: 1, sorted };
  const percent =
    slider ?? (typeof params.effort_on_mine === "number" ? params.effort_on_mine : null);
  if (percent !== null) {
    // The lamp is the effort: it stands over the hand or over the cloud.
    const effort = clamp01(percent / 100);
    return {
      ...rest,
      ...WIDE,
      effort,
      glow: effort,
      lampX: 0.5 + (0.5 - effort) * 0.44,
      lampY: 0.44 + (effort - 0.5) * 0.24,
    };
  }
  if (sorted > MINE) {
    return { ...rest, ...even, zoom: 1.5, camX: CLOUD.x, camY: 160 };
  }
  if (sorted > 0) {
    return { ...rest, ...even, zoom: 1.45, camX: 330, camY: 372 };
  }
  return { ...rest, ...even, zoom: 1.5, camX: 540, camY: 240 };
}

function transitionMs(from: PilesFrame, to: PilesFrame): number {
  if (from.enter !== to.enter) {
    return 2600;
  }
  const moved = Math.abs(to.sorted - from.sorted);
  return moved > 0 ? 1100 + 550 * moved : 1500;
}

export function pilesPuppets(frame: PilesFrame): PuppetList {
  const shapes: Shape[] = [];

  const formed = clamp01((frame.sorted - MINE) / HOLDER_LEAD);
  if (formed > 0) {
    shapes.push({
      role: "cloud",
      layer: "far",
      alpha: formed,
      points: cloud(CLOUD.x + (1 - easeOut(formed)) * 60, CLOUD.y),
    });
  }

  const raised = clamp01(frame.sorted / HOLDER_LEAD);
  if (raised > 0) {
    const y = HAND.y + (1 - easeOut(raised)) * HAND_DROP;
    shapes.push({
      role: "rod",
      layer: "near",
      alpha: 1,
      points: rect(HAND.x - 3.5, y + 50, 7, WORLD.height - y - 50),
    });
    shapes.push({ role: "cuff", layer: "near", alpha: 1, points: placed(CUFF, HAND.x, y) });
    for (const part of HAND_PARTS) {
      shapes.push({ role: "hand", layer: "near", alpha: 1, points: placed(part, HAND.x, y) });
    }
  }

  WORRIES.forEach((worry, index) => {
    const mine = index < MINE;
    const appear = clamp01(frame.enter * 1.5 - index * 0.1);
    if (appear <= 0) {
      return;
    }
    const order = (mine ? 0 : MINE) + (index % MINE) * FLIGHT_GAP;
    const flight = easeInOut(clamp01(frame.sorted - FLIGHT_START - order));
    // Effort makes what is up to you grow. Nothing makes the rest grow.
    const scale = mine ? 1 + (frame.effort - 0.5) * 0.3 * flight : 1;
    const holder = mine ? HAND : CLOUD;
    const slot = (mine ? HAND_SLOTS : CLOUD_SLOTS)[index % MINE];
    const restY = holder.y + slot.y - worry.foot * scale;
    const x = worry.pile.x + (holder.x + slot.x - worry.pile.x) * flight;
    const y =
      worry.pile.y +
      (restY - worry.pile.y) * flight -
      Math.sin(Math.PI * flight) * ARC -
      (1 - easeOut(appear)) * 40;
    const angle = worry.pile.tilt * (1 - flight);
    const haze = mine ? 0 : HAZE * flight;
    const cos = Math.cos(angle) * scale;
    const sin = Math.sin(angle) * scale;

    if (mine && frame.glow * flight > 0) {
      shapes.push({
        role: "glow",
        layer: "dye",
        alpha: frame.glow * flight,
        points: disc(x, y, GLOW_RADIUS * scale * (0.7 + 0.3 * frame.glow), 28),
      });
    }
    for (const part of worry.parts) {
      const cut = {
        role: `worry:${worry.name}`,
        points: placed(part.points, x, y, scale, angle),
        ...(part.hole
          ? {
              hole: {
                x: x + part.hole.x * cos - part.hole.y * sin,
                y: y + part.hole.x * sin + part.hole.y * cos,
                r: part.hole.r * scale,
              },
            }
          : {}),
      };
      shapes.push({ ...cut, layer: "near", alpha: appear * (1 - haze) });
      if (haze > 0) {
        shapes.push({ ...cut, layer: "far", alpha: appear * haze });
      }
    }
  });

  return { shapes };
}

export const PILES: SceneKind<PilesFrame> = {
  look: { ground: "earth", sway: 0.6, pivot: [HAND.x, 470], dye: [0.86, 0.27, 0.16] },
  target: pilesTarget,
  puppets: pilesPuppets,
  transitionMs,
  readout: (frame, { percent }) => percent.format(clamp01(frame.effort)),
};

import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, limb, placed, rect, smooth } from "./puppet";

/** Ubuntu ("I am because we are") shared-flame frame. */
export interface UbuntuFrame extends StageFrame {
  /** Number of lit lanterns in the circle, 1 to 5. */
  shared: number;
  /** 0 = isolated single lantern, 1 = circle linked together. */
  circle: number;
}

const GROUND = 460;
const POSITIONS = [512, 376, 648, 250, 774];

const HOLDER = [
  disc(0, -96, 9, 16),
  rect(-3.5, -88, 7, 6),
  smooth([-9, -82, 0, -84, 9, -82, 12, -44, 0, -40, -12, -44]),
  limb([-4, -42, -6, -18, -7, 0], [5.5, 4.8, 3.8]),
  limb([4, -42, 6, -18, 7, 0], [5.5, 4.8, 3.8]),
  limb([0, -76, 16, -68, 24, -76], [4.5, 4, 3.5]),
];

export function ubuntuTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): UbuntuFrame {
  if (params === null) {
    return {
      light: 0.42,
      shared: 1,
      circle: 0,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.5,
      lampY: 0.42,
    };
  }
  const own = typeof params.shared === "number" ? params.shared : 1;
  const shared = Math.min(5, Math.max(1, slider ?? own));
  const circle = params.circle === true || shared > 1 ? 1 : 0;
  const ratio = (shared - 1) / 4;
  return {
    light: 0.44 + 0.56 * ratio,
    shared,
    circle,
    zoom: 1.06 - 0.1 * ratio,
    camX: 512,
    camY: 318,
    lampX: 0.5,
    lampY: 0.44 - 0.08 * ratio,
  };
}

export function ubuntuPuppets(frame: UbuntuFrame): PuppetList {
  const shapes: Shape[] = [];
  const count = frame.shared;

  // Linking arc across the circle as flames are shared.
  if (count > 1.2) {
    const span = clamp01((count - 1) / 4);
    shapes.push({
      role: "circle-bond",
      layer: "far",
      alpha: 0.55 * span,
      points: limb(
        [
          512 - 270 * span,
          362,
          512 - 135 * span,
          312,
          512,
          298,
          512 + 135 * span,
          312,
          512 + 270 * span,
          362,
        ],
        [2, 3, 3.5, 3, 2],
      ),
    });
  }

  for (let i = 0; i < POSITIONS.length; i += 1) {
    const lit = easeOut(clamp01(count - i));
    const x = POSITIONS[i];
    const scale = i === 0 ? 1 : 0.92;
    const facing = i === 0 ? 1 : x < 512 ? 1 : -1;

    // Every community member stands in place; unlit ones rest in soft far shadow until shared.
    const layer = lit > 0.4 ? "near" : "far";
    const alpha = 0.28 + 0.72 * lit;
    for (const part of HOLDER) {
      shapes.push({
        role: `person-${i}`,
        layer,
        alpha,
        points: part.map((v, idx) =>
          idx % 2 === 0 ? x + v * facing * scale : GROUND + v * scale,
        ),
      });
    }

    // Candle / lantern held in hand.
    const candleX = x + 24 * facing * scale;
    const candleY = GROUND - 86 * scale;
    shapes.push({
      role: `candle-${i}`,
      layer,
      alpha,
      points: rect(candleX - 4, candleY, 8, 16),
    });

    if (lit > 0.05) {
      shapes.push({
        role: `flame-${i}`,
        layer: "dye",
        alpha: lit,
        points: placed(almond(15 * lit, 7 * lit), candleX, candleY - 12 * lit, 1, -Math.PI / 2),
      });
    }
  }

  return { shapes };
}

export const UBUNTU: SceneKind<UbuntuFrame> = {
  look: { ground: "earth", sway: 0.55, pivot: [512, 460], dye: [0.96, 0.62, 0.2] },
  target: ubuntuTarget,
  puppets: ubuntuPuppets,
  transitionMs: (from, to) => Math.max(900, Math.abs(to.shared - from.shared) * 420),
  readout: (frame, { numbers, max }) =>
    `${numbers.format(Math.round(frame.shared))} / ${numbers.format(max)}`,
};

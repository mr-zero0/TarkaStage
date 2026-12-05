import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, rect } from "./puppet";

/** David Hume (cue ball striking object ball while learned expectation arc appears in mind) frame. */
export interface BilliardHabitFrame extends StageFrame {
  /** 0 = isolated motion snapshot, 100 = luminous learned expectation trail. */
  expectation: number;
}

export function billiardHabitTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): BilliardHabitFrame {
  if (params === null) {
    return { light: 0.48, expectation: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const own = typeof params.expectation === "number" ? params.expectation : 25;
  const expectation = Math.min(100, Math.max(0, slider ?? own));
  const t = expectation / 100;
  return {
    light: 0.46 + 0.54 * t,
    expectation,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.42 + 0.16 * t,
    lampY: 0.35,
  };
}

export function billiardHabitPuppets(frame: BilliardHabitFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.expectation / 100));

  // Green felt tabletop plank rail.
  shapes.push({
    role: "table-rail",
    layer: "near",
    alpha: 1,
    points: rect(150, 386, 724, 34),
  });

  // White cue ball rolling in from the left toward point of contact.
  const cueX = 240 + 195 * t;
  shapes.push({
    role: "cue-ball",
    layer: "near",
    alpha: 1,
    points: disc(cueX, 348, 34, 24),
  });

  // Crimson target ball responding along predicted arc.
  const targetX = 528 + 210 * Math.max(0, t - 0.18);
  shapes.push({
    role: "target-ball",
    layer: "dye",
    alpha: 0.95,
    points: disc(targetX, 348, 34, 24),
  });

  // Customary mental expectation beads hovering above as experience connects event A to B.
  for (let i = 0; i < 6; i += 1) {
    const bx = 260 + i * 94;
    const by = 225 - Math.sin((i / 5) * Math.PI) * 55;
    shapes.push({
      role: `habit-node-${i}`,
      layer: "dye",
      alpha: 0.15 + 0.8 * clamp01(t * 1.3 - i * 0.12),
      points: disc(bx, by, 10 + 5 * t, 14),
    });
  }
  shapes.push({
    role: "habit-bridge",
    layer: "far",
    alpha: 0.25 + 0.65 * t,
    points: limb([260, 225, 730, 225], [6, 6]),
  });

  return { shapes };
}

export const BILLIARD_HABIT: SceneKind<BilliardHabitFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 420], dye: [0.95, 0.78, 0.44] },
  target: billiardHabitTarget,
  puppets: billiardHabitPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.expectation - from.expectation) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.expectation) / 100),
};

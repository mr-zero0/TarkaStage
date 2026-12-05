import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Epicurus & the Garden (peaceful olive arbor & shared table replacing hurried excess) frame. */
export interface QuietGardenFrame extends StageFrame {
  /** 0 = crowded restless clutter, 100 = calm friendship under garden arbor. */
  contentment: number;
}

export function quietGardenTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): QuietGardenFrame {
  if (params === null) {
    return { light: 0.48, contentment: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const own = typeof params.contentment === "number" ? params.contentment : 25;
  const contentment = Math.min(100, Math.max(0, slider ?? own));
  const t = contentment / 100;
  return {
    light: 0.46 + 0.54 * t,
    contentment,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function quietGardenPuppets(frame: QuietGardenFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.contentment / 100));

  // Olive canopy leaves arching overhead.
  for (let i = 0; i < 6; i += 1) {
    shapes.push({
      role: `olive-leaf-${i}`,
      layer: "far",
      alpha: 0.45 + 0.45 * t,
      points: placed(almond(108, 20), 210 + i * 120, 146 + (i % 2) * 28, 1, -0.35 + i * 0.14),
    });
  }

  // Humble wooden porch table and shared loaf/bowl.
  shapes.push({ role: "garden-table", layer: "near", alpha: 1, points: rect(312, 372, 400, 22) });
  shapes.push({ role: "garden-leg-l", layer: "near", alpha: 1, points: rect(348, 394, 18, 70) });
  shapes.push({ role: "garden-leg-r", layer: "near", alpha: 1, points: rect(658, 394, 18, 70) });
  shapes.push({ role: "shared-bread", layer: "dye", alpha: 0.8 + 0.2 * t, points: disc(512, 354, 28, 18) });

  // Companions sitting harmoniously around the table as frantic ambition settles.
  shapes.push({ role: "friend-left", layer: "near", alpha: 0.9, points: rect(248, 294, 34, 92) });
  shapes.push({ role: "friend-left-head", layer: "near", alpha: 0.9, points: disc(265, 268, 22, 16) });
  shapes.push({ role: "friend-right", layer: "near", alpha: 0.9, points: rect(742, 294, 34, 92) });
  shapes.push({ role: "friend-right-head", layer: "near", alpha: 0.9, points: disc(759, 268, 22, 16) });

  // Warm ambient garden glow centered over the conversation.
  shapes.push({
    role: "friendship-halo",
    layer: "dye",
    alpha: 0.25 + 0.65 * t,
    points: disc(512, 264, 52 + 24 * t, 28),
  });

  return { shapes };
}

export const QUIET_GARDEN: SceneKind<QuietGardenFrame> = {
  look: { ground: "earth", sway: 0.5, pivot: [512, 464], dye: [0.91, 0.78, 0.44] },
  target: quietGardenTarget,
  puppets: quietGardenPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.contentment - from.contentment) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.contentment) / 100),
};

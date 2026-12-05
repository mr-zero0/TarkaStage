import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Socrates (peeling away layers of assumption with honest questions) frame. */
export interface LanternLayersFrame extends StageFrame {
  /** 0 = unexamined thick assumptions, 100 = clear inner inquiry. */
  depth: number;
}

export function lanternLayersTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): LanternLayersFrame {
  if (params === null) {
    return {
      light: 0.44,
      depth: 10,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.5,
      lampY: 0.42,
    };
  }
  const own = typeof params.depth === "number" ? params.depth : 20;
  const depth = Math.min(100, Math.max(0, slider ?? own));
  const t = depth / 100;
  return {
    light: 0.45 + 0.55 * t,
    depth,
    zoom: 1 + 0.08 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.44 - 0.08 * t,
  };
}

export function lanternLayersPuppets(frame: LanternLayersFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.depth / 100));

  // Athenian porch pediment framing the inquiry.
  shapes.push({
    role: "pediment",
    layer: "far",
    alpha: 0.65,
    points: [180, 146, 512, 76, 844, 146, 844, 166, 180, 166],
  });
  shapes.push({
    role: "left-column",
    layer: "far",
    alpha: 0.6,
    points: rect(206, 166, 26, 300),
  });
  shapes.push({
    role: "right-column",
    layer: "far",
    alpha: 0.6,
    points: rect(792, 166, 26, 300),
  });

  // Three outer veil curtains parting as questioning deepens.
  for (let i = 0; i < 3; i += 1) {
    const spread = 56 + i * 44 + t * (120 + i * 32);
    const fade = 1 - t * (0.45 + i * 0.14);
    shapes.push({
      role: `veil-left-${i}`,
      layer: "near",
      alpha: Math.max(0.2, fade),
      points: rect(512 - spread - 28, 174 + i * 10, 28, 286 - i * 16),
    });
    shapes.push({
      role: `veil-right-${i}`,
      layer: "near",
      alpha: Math.max(0.2, fade),
      points: rect(512 + spread, 174 + i * 10, 28, 286 - i * 16),
    });
  }

  // Central lantern pedestal and living flame of inquiry.
  shapes.push({
    role: "pedestal",
    layer: "near",
    alpha: 1,
    points: rect(498, 336, 28, 130),
  });
  shapes.push({
    role: "flame-halo",
    layer: "dye",
    alpha: 0.35 + 0.65 * t,
    points: disc(512, 290, 24 + 26 * t, 22),
  });
  shapes.push({
    role: "flame-core",
    layer: "dye",
    alpha: 0.75 + 0.25 * t,
    points: placed(almond(26 + 14 * t, 14 + 8 * t), 512, 288, 1, -Math.PI / 2),
  });

  return { shapes };
}

export const LANTERN_LAYERS: SceneKind<LanternLayersFrame> = {
  look: { ground: "earth", sway: 0.65, pivot: [512, 466], dye: [0.95, 0.7, 0.22] },
  target: lanternLayersTarget,
  puppets: lanternLayersPuppets,
  transitionMs: (from, to) => Math.max(750, Math.abs(to.depth - from.depth) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.depth) / 100),
};

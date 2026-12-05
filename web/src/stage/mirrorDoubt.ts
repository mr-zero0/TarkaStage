import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Rene Descartes (methodical doubt clearing shaky screens down to thinking awareness) frame. */
export interface MirrorDoubtFrame extends StageFrame {
  /** 0 = cluttered unexamined screens, 100 = clear bedrock of awareness. */
  doubt: number;
}

export function mirrorDoubtTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): MirrorDoubtFrame {
  if (params === null) {
    return {
      light: 0.44,
      doubt: 15,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.5,
      lampY: 0.4,
    };
  }
  const own = typeof params.doubt === "number" ? params.doubt : 25;
  const doubt = Math.min(100, Math.max(0, slider ?? own));
  const t = doubt / 100;
  return {
    light: 0.45 + 0.55 * t,
    doubt,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.38,
  };
}

export function mirrorDoubtPuppets(frame: MirrorDoubtFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.doubt / 100));

  // Four stacked assumption panels tilting outward as doubt tests each belief.
  for (let i = 0; i < 4; i += 1) {
    const progress = clamp01(t * 1.4 - i * 0.14);
    const side = i % 2 === 0 ? -1 : 1;
    const x = 512 + side * (50 + i * 26 + progress * 165);
    const y = 260 + i * 18 + progress * 110;
    shapes.push({
      role: `screen-${i}`,
      layer: "near",
      alpha: Math.max(0.18, 1 - progress * 0.72),
      points: placed(rect(-36, -90, 72, 180), x, y, 1, side * progress * 0.85),
    });
  }

  // Unshakable inner candle of thinking awareness ("Cogito").
  shapes.push({
    role: "candle-stand",
    layer: "near",
    alpha: 1,
    points: rect(496, 338, 32, 128),
  });
  shapes.push({
    role: "cogito-glow",
    layer: "dye",
    alpha: 0.3 + 0.7 * t,
    points: disc(512, 294, 24 + 28 * t, 20),
  });
  shapes.push({
    role: "cogito-flame",
    layer: "dye",
    alpha: 0.8 + 0.2 * t,
    points: placed(almond(26 + 12 * t, 12 + 6 * t), 512, 292, 1, -Math.PI / 2),
  });

  return { shapes };
}

export const MIRROR_DOUBT: SceneKind<MirrorDoubtFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 466], dye: [0.96, 0.78, 0.36] },
  target: mirrorDoubtTarget,
  puppets: mirrorDoubtPuppets,
  transitionMs: (from, to) => Math.max(750, Math.abs(to.doubt - from.doubt) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.doubt) / 100),
};

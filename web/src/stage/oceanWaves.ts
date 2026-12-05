import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, smooth } from "./puppet";

/** Adi Shankara (one ocean, many waves: non-dual awareness) frame. */
export interface OceanWavesFrame extends StageFrame {
  /** 0 = focusing on separate sharp crests, 100 = seeing one undivided ocean. */
  perspective: number;
}

export function oceanWavesTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): OceanWavesFrame {
  if (params === null) {
    return {
      light: 0.48,
      perspective: 20,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.5,
      lampY: 0.36,
    };
  }
  const own = typeof params.perspective === "number" ? params.perspective : 25;
  const perspective = Math.min(100, Math.max(0, slider ?? own));
  const t = perspective / 100;
  return {
    light: 0.46 + 0.54 * t,
    perspective,
    zoom: 1 + 0.08 * (1 - t),
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.32,
  };
}

export function oceanWavesPuppets(frame: OceanWavesFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.perspective / 100));
  const waveAmp = 54 * (1 - t * 0.72);

  // Full moon reflected as one luminous center regardless of wave count.
  shapes.push({
    role: "moon-orb",
    layer: "dye",
    alpha: 0.45 + 0.55 * t,
    points: disc(512, 168, 42 + 12 * t, 24),
  });

  // Three distinct rising wave silhouettes that merge smoothly into one continuous horizon.
  for (let i = 0; i < 3; i += 1) {
    const cx = 256 + i * 256;
    const peakY = 340 - waveAmp * (i === 1 ? 1.15 : 0.85);
    shapes.push({
      role: `wave-${i}`,
      layer: i === 1 ? "near" : "far",
      alpha: i === 1 ? 1 : 0.68,
      points: smooth([
        cx - 170, 446,
        cx - 72, 390,
        cx, peakY,
        cx + 72, 390,
        cx + 170, 446,
      ]),
    });
  }

  // Dyed clay-like unity ribbon uniting all waves at the base.
  shapes.push({
    role: "unity-tide",
    layer: "dye",
    alpha: 0.25 + 0.65 * t,
    points: [96, 426 - 10 * t, 928, 426 - 10 * t, 928, 466, 96, 466],
  });

  return { shapes };
}

export const OCEAN_WAVES: SceneKind<OceanWavesFrame> = {
  look: { ground: "water", sway: 0.8, pivot: [512, 430], dye: [0.95, 0.74, 0.34] },
  target: oceanWavesTarget,
  puppets: oceanWavesPuppets,
  transitionMs: (from, to) => Math.max(800, Math.abs(to.perspective - from.perspective) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.perspective) / 100),
};

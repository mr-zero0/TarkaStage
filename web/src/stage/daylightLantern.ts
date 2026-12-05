import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, placed, rect } from "./puppet";

/** Diogenes & Cynicism (plain wooden tub & noon lantern clearing away heavy status trophies) frame. */
export interface DaylightLanternFrame extends StageFrame {
  /** 0 = towering heavy status boxes, 100 = light simple noonday clarity. */
  simplicity: number;
}

export function daylightLanternTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): DaylightLanternFrame {
  if (params === null) {
    return { light: 0.48, simplicity: 15, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.34 };
  }
  const own = typeof params.simplicity === "number" ? params.simplicity : 25;
  const simplicity = Math.min(100, Math.max(0, slider ?? own));
  const t = simplicity / 100;
  return {
    light: 0.45 + 0.55 * t,
    simplicity,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function daylightLanternPuppets(frame: DaylightLanternFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.simplicity / 100));

  // Stacked gilded trophy pedestals shrink & drift away as simplicity rises.
  for (let i = 0; i < 4; i += 1) {
    const fade = clamp01(1 - t * 1.2 + i * 0.1);
    const side = i % 2 === 0 ? -1 : 1;
    shapes.push({
      role: `trophy-block-${i}`,
      layer: "far",
      alpha: 0.85 * fade,
      points: placed(
        rect(-42, -26, 84, 52),
        220 + (i % 2) * 580 + side * t * 90,
        420 - Math.floor(i / 2) * 76,
        1,
        side * t * 0.3,
      ),
    });
  }

  // Ground stone & Diogenes' humble clay pithos barrel silhouette.
  shapes.push({ role: "agora-step", layer: "near", alpha: 1, points: rect(170, 444, 684, 34) });
  shapes.push({ role: "pithos-jar", layer: "near", alpha: 0.95, points: rect(362, 346, 128, 98) });

  // Held high noon lantern shining plainly above status noise.
  shapes.push({ role: "lantern-post", layer: "near", alpha: 1, points: rect(548, 224, 14, 220) });
  shapes.push({
    role: "noonday-flame",
    layer: "dye",
    alpha: 0.55 + 0.45 * t,
    points: disc(555, 198, 36 + 18 * t, 24),
  });

  return { shapes };
}

export const DAYLIGHT_LANTERN: SceneKind<DaylightLanternFrame> = {
  look: { ground: "earth", sway: 0.55, pivot: [512, 478], dye: [0.98, 0.83, 0.46] },
  target: daylightLanternTarget,
  puppets: daylightLanternPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.simplicity - from.simplicity) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.simplicity) / 100),
};

import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Mahāvīra Anekāntavāda frame: rotating multi-faceted crystal showing complementary angles. */
export interface FacetPrismFrame extends StageFrame {
  angles: number;
}

export function facetPrismTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): FacetPrismFrame {
  if (params === null) {
    return { light: 0.5, angles: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const angles = readPercent(params, "angles", slider, 55);
  const t = angles / 100;
  return {
    light: 0.48 + 0.5 * t,
    angles,
    zoom: 1 + 0.04 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.35,
  };
}

export function facetPrismPuppets(frame: FacetPrismFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.angles / 100));

  shapes.push({ role: "plinth", layer: "near", alpha: 1, points: rect(380, 410, 264, 34) });
  shapes.push({
    role: "core-prism",
    layer: "near",
    alpha: 1,
    points: placed(rect(-58, -86, 116, 172), 512, 295, 1, t * 0.78),
  });

  // Seven radial rays reveal partial views combining into a whole.
  for (let i = 0; i < 7; i += 1) {
    const visible = t * 7 > i ? 1 : 0.16;
    const rad = -Math.PI * 0.85 + (i / 6) * Math.PI * 0.7;
    const px = 512 + Math.cos(rad) * 170;
    const py = 275 + Math.sin(rad) * 145;
    shapes.push({
      role: `facet-${i}`,
      layer: "dye",
      alpha: visible * 0.9,
      points: placed(almond(34, 14), px, py, 1, rad),
    });
  }
  shapes.push({ role: "sun-core", layer: "dye", alpha: 0.4 + 0.55 * t, points: disc(512, 295, 34, 18) });

  return { shapes };
}

export const FACET_PRISM: SceneKind<FacetPrismFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 444], dye: [0.95, 0.72, 0.38] },
  target: facetPrismTarget,
  puppets: facetPrismPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.angles - from.angles) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.angles) / 100),
};

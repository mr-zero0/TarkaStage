import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, disc, limb, placed, rect } from "./puppet";

/** Pantheism frame: roots, water, canopy, and stars glowing with one shared life. */
export interface CosmicWeaveFrame extends StageFrame {
  unity: number;
}

export function cosmicWeaveTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): CosmicWeaveFrame {
  if (params === null) {
    return { light: 0.5, unity: 25, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.34 };
  }
  const unity = readPercent(params, "unity", slider, 55);
  const t = unity / 100;
  return {
    light: 0.48 + 0.52 * t,
    unity,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.35 - 0.08 * t,
  };
}

export function cosmicWeavePuppets(frame: CosmicWeaveFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.unity / 100));

  // World-tree silhouette anchoring earth and canopy.
  shapes.push({ role: "earth-floor", layer: "near", alpha: 1, points: rect(120, 446, 784, 34) });
  shapes.push({
    role: "trunk",
    layer: "near",
    alpha: 1,
    points: limb([512, 456, 512, 345, 512, 238], [32, 20, 14]),
  });
  shapes.push({
    role: "root-left",
    layer: "near",
    alpha: 1,
    points: limb([500, 440, 390, 466, 260, 488], [16, 10, 6]),
  });
  shapes.push({
    role: "root-right",
    layer: "near",
    alpha: 1,
    points: limb([524, 440, 634, 466, 764, 488], [16, 10, 6]),
  });

  // Glowing golden sap veins uniting roots, branches, and sky rings.
  const boughs = [
    [-130, 195, -0.45],
    [130, 195, 0.45],
    [0, 150, 0],
    [-85, 250, -0.7],
    [85, 250, 0.7],
  ];
  for (let i = 0; i < boughs.length; i += 1) {
    const [dx, py, angle] = boughs[i];
    shapes.push({
      role: `bough-glow-${i}`,
      layer: "dye",
      alpha: 0.25 + 0.72 * t,
      points: placed(almond(56 + t * 28, 18 + t * 10), 512 + dx, py, 1, angle),
    });
  }

  shapes.push({
    role: "cosmos-halo",
    layer: "dye",
    alpha: 0.2 + 0.65 * t,
    points: disc(512, 228, 128 + t * 38, 28),
    hole: { x: 512, y: 228, r: 96 + t * 26 },
  });

  return { shapes };
}

export const COSMIC_WEAVE: SceneKind<CosmicWeaveFrame> = {
  look: { ground: "earth", sway: 0.5, pivot: [512, 456], dye: [0.94, 0.78, 0.4] },
  target: cosmicWeaveTarget,
  puppets: cosmicWeavePuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.unity - from.unity) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.unity) / 100),
};

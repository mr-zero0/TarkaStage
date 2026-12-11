import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, disc, placed, rect } from "./puppet";

/** Pragmatism frame: testing ideas like heavy stones on a working timber span. */
export interface BlueprintBridgeFrame extends StageFrame {
  trial: number;
}

export function blueprintBridgeTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): BlueprintBridgeFrame {
  if (params === null) {
    return { light: 0.5, trial: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.38 };
  }
  const trial = readPercent(params, "trial", slider, 50);
  const t = trial / 100;
  return {
    light: 0.5 + 0.45 * t,
    trial,
    zoom: 1 + 0.04 * t,
    camX: 512,
    camY: 320,
    lampX: 0.46 + 0.1 * t,
    lampY: 0.38,
  };
}

export function blueprintBridgePuppets(frame: BlueprintBridgeFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.trial / 100));

  // Paper scrolls stacked passively on the left vs tested bridge span on the right.
  shapes.push({ role: "paper-pedestal", layer: "far", alpha: 0.72, points: rect(140, 310, 96, 146) });
  shapes.push({ role: "scroll-top", layer: "far", alpha: 0.72, points: disc(188, 290, 28, 16) });

  shapes.push({ role: "pier-left", layer: "near", alpha: 1, points: rect(340, 385, 60, 120) });
  shapes.push({ role: "pier-right", layer: "near", alpha: 1, points: rect(780, 385, 60, 120) });
  shapes.push({
    role: "tested-beam",
    layer: "near",
    alpha: 1,
    points: placed(rect(-245, -14, 490, 28), 590, 386, 1, (1 - t) * -0.04),
  });

  // Load weight lowers cleanly onto the working span, proving practical truth.
  const weightY = 175 + t * 165;
  shapes.push({ role: "test-stone", layer: "dye", alpha: 0.92, points: disc(590, weightY, 34, 18) });
  shapes.push({
    role: "span-lamp",
    layer: "dye",
    alpha: 0.28 + 0.72 * t,
    points: rect(560, 355, 60, 18),
  });

  return { shapes };
}

export const BLUEPRINT_BRIDGE: SceneKind<BlueprintBridgeFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 466], dye: [0.92, 0.74, 0.38] },
  target: blueprintBridgeTarget,
  puppets: blueprintBridgePuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.trial - from.trial) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.trial) / 100),
};

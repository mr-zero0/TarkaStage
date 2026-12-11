import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, disc, limb } from "./puppet";

/** Nāgārjuna frame: Indra's Net of jewelled nodes moving together in mutual dependence. */
export interface IndrasNetFrame extends StageFrame {
  ripple: number;
}

export function indrasNetTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): IndrasNetFrame {
  if (params === null) {
    return { light: 0.5, ripple: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.36 };
  }
  const ripple = readPercent(params, "ripple", slider, 50);
  const t = ripple / 100;
  return {
    light: 0.48 + 0.48 * t,
    ripple,
    zoom: 1 + 0.04 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34,
  };
}

export function indrasNetPuppets(frame: IndrasNetFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.ripple / 100));
  const lift = (t - 0.5) * 65;

  const nodes: [number, number][] = [
    [512, 270 - lift * 0.9],
    [320, 225 - lift * 0.45],
    [704, 225 - lift * 0.45],
    [360, 385 + lift * 0.4],
    [664, 385 + lift * 0.4],
  ];

  const links: [number, number][] = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [1, 3],
    [2, 4],
    [1, 2],
    [3, 4],
  ];
  for (let i = 0; i < links.length; i += 1) {
    const [a, b] = links[i];
    shapes.push({
      role: `thread-${i}`,
      layer: "near",
      alpha: 0.85,
      points: limb([nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1]], [3.5, 3.5]),
    });
  }
  for (let i = 0; i < nodes.length; i += 1) {
    shapes.push({
      role: `jewel-${i}`,
      layer: i === 0 ? "dye" : "near",
      alpha: i === 0 ? 0.95 : 0.72 + 0.28 * t,
      points: disc(nodes[i][0], nodes[i][1], i === 0 ? 30 : 22, 18),
    });
  }

  return { shapes };
}

export const INDRAS_NET: SceneKind<IndrasNetFrame> = {
  look: { ground: "none", sway: 0.55, pivot: [512, 270], dye: [0.95, 0.78, 0.44] },
  target: indrasNetTarget,
  puppets: indrasNetPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.ripple - from.ripple) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.ripple) / 100),
};

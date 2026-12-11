import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, readPercent } from "./motion";
import { type PuppetList, type Shape, almond, disc, placed, rect } from "./puppet";

/** Zera Yacob Hatata frame: weighing rival customs under one steady lamp of clear reason. */
export interface HatataLampFrame extends StageFrame {
  inquiry: number;
}

export function hatataLampTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): HatataLampFrame {
  if (params === null) {
    return { light: 0.46, inquiry: 20, zoom: 1, camX: 512, camY: 320, lampX: 0.5, lampY: 0.38 };
  }
  const inquiry = readPercent(params, "inquiry", slider, 55);
  const t = inquiry / 100;
  return {
    light: 0.46 + 0.52 * t,
    inquiry,
    zoom: 1 + 0.05 * t,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.36 - 0.06 * t,
  };
}

export function hatataLampPuppets(frame: HatataLampFrame): PuppetList {
  const shapes: Shape[] = [];
  const t = easeInOut(clamp01(frame.inquiry / 100));

  // Ethiopian cave scholar's stone reading desk & lamp of hatata inquiry.
  shapes.push({ role: "stone-desk", layer: "near", alpha: 1, points: rect(230, 412, 564, 34) });
  shapes.push({ role: "lamp-stand", layer: "near", alpha: 1, points: [478, 412, 546, 412, 532, 376, 492, 376] });
  shapes.push({
    role: "reason-flame",
    layer: "dye",
    alpha: 0.42 + 0.58 * t,
    points: placed(almond(32 + t * 24, 15 + t * 10), 512, 326 - t * 18, 1, -Math.PI / 2),
  });

  // Three rival tradition scrolls laid out for equal examination.
  for (let i = 0; i < 3; i += 1) {
    const sx = 310 + i * 202;
    shapes.push({
      role: `scroll-${i}`,
      layer: "near",
      alpha: 0.5 + 0.5 * t,
      points: rect(sx - 44, 384, 88, 22),
    });
    shapes.push({
      role: `scroll-halo-${i}`,
      layer: "dye",
      alpha: 0.25 + 0.6 * t,
      points: disc(sx, 360, 20 + 10 * t, 14),
    });
  }

  return { shapes };
}

export const HATATA_LAMP: SceneKind<HatataLampFrame> = {
  look: { ground: "earth", sway: 0.45, pivot: [512, 446], dye: [0.95, 0.76, 0.38] },
  target: hatataLampTarget,
  puppets: hatataLampPuppets,
  transitionMs: (from, to) => Math.max(700, Math.abs(to.inquiry - from.inquiry) * 14),
  readout: (frame, { percent }) => percent.format(Math.round(frame.inquiry) / 100),
};

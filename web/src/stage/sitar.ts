import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, disc, limb, placed, rect, smooth } from "./puppet";

/** Buddhist Middle Way (sitar string) frame. */
export interface SitarFrame extends StageFrame {
  /** 0 = slack string, 50 = tuned Middle Way, 100 = overwound and strained. */
  tension: number;
  /** 0 = faint opening silhouette, 1 = active tuning. */
  tuned: number;
}

const BRIDGE_X = 336;
const PEG_X = 768;
const STRING_Y = 300;

export function sitarTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): SitarFrame {
  if (params === null) {
    return {
      light: 0.46,
      tension: 50,
      tuned: 0,
      zoom: 1,
      camX: 512,
      camY: 312,
      lampX: 0.36,
      lampY: 0.42,
    };
  }
  const own = typeof params.tension === "number" ? params.tension : 50;
  const tension = Math.min(100, Math.max(0, slider ?? own));
  const tuned = params.tuned === true ? 1 : 0.85;
  const harmony = 1 - Math.abs(tension - 50) / 50;
  return {
    light: 0.56 + 0.44 * harmony,
    tension,
    tuned,
    zoom: 0.98 + 0.08 * harmony,
    camX: 512,
    camY: 310,
    lampX: 0.3 + 0.14 * harmony,
    lampY: 0.44 - 0.06 * harmony,
  };
}

function stringPoints(tension: number, harmony: number): Shape[] {
  const shapes: Shape[] = [];
  if (tension >= 84) {
    // Overwound string snaps near the middle, recoiling toward the bridge and peg.
    const snap = clamp01((tension - 84) / 16);
    const leftEnd = 528 - snap * 76;
    const rightStart = 548 + snap * 76;
    shapes.push({
      role: "string-left",
      layer: "near",
      alpha: 1,
      points: limb([BRIDGE_X, STRING_Y, leftEnd, STRING_Y - 12 - snap * 22], [2.4, 2]),
    });
    shapes.push({
      role: "string-right",
      layer: "near",
      alpha: 1,
      points: limb([rightStart, STRING_Y + 10 + snap * 20, PEG_X, STRING_Y], [2, 2.4]),
    });
    return shapes;
  }

  // Slack string droops in a gentle curve; tuned middle pulls clean and straight.
  const slack = clamp01((50 - tension) / 50);
  const sag = slack * 44;
  const spine: number[] = [];
  const segments = 12;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const x = BRIDGE_X + (PEG_X - BRIDGE_X) * t;
    const y = STRING_Y + Math.sin(t * Math.PI) * sag;
    spine.push(x, y);
  }
  shapes.push({
    role: "string",
    layer: "near",
    alpha: 1,
    points: limb(spine, Array.from({ length: segments + 1 }, () => 2.2)),
  });

  if (harmony > 0.65) {
    // Resonant sound waves when tuned near the Middle Way.
    const glow = clamp01((harmony - 0.65) / 0.35);
    for (const spread of [16, 30]) {
      shapes.push({
        role: `resonance-${spread}`,
        layer: "dye",
        alpha: glow * (spread === 16 ? 0.55 : 0.32),
        points: limb(
          [
            BRIDGE_X + 60,
            STRING_Y - spread,
            552,
            STRING_Y - spread * 1.45,
            PEG_X - 60,
            STRING_Y - spread,
          ],
          [1.6, 2.4, 1.6],
        ),
      });
    }
  }
  return shapes;
}

export function sitarPuppets(frame: SitarFrame): PuppetList {
  const shapes: Shape[] = [];
  const off = (frame.tension - 50) / 50;
  const harmony = clamp01(1 - Math.abs(off));
  const fade = easeInOut(clamp01(frame.tuned));

  // Carved gourd resonator + dyed-leather soundboard window.
  shapes.push({
    role: "gourd",
    layer: "near",
    alpha: 1,
    points: smooth([
      194, 304, 212, 250, 266, 224, 326, 232, 366, 278, 366, 342, 324, 386, 262, 392, 210, 362,
    ]),
  });
  shapes.push({
    role: "soundboard",
    layer: "dye",
    alpha: 0.45 + 0.55 * harmony,
    points: disc(282, 310, 42 + 6 * harmony, 24),
  });

  // Neck, frets, bridge, and turning peg.
  shapes.push({ role: "neck", layer: "near", alpha: 1, points: rect(344, 306, 466, 24) });
  shapes.push({ role: "headstock", layer: "near", alpha: 1, points: rect(782, 286, 32, 54) });
  shapes.push({ role: "bridge", layer: "near", alpha: 1, points: rect(BRIDGE_X - 4, 294, 8, 18) });
  shapes.push({ role: "nut", layer: "near", alpha: 1, points: rect(PEG_X - 4, 294, 8, 18) });

  for (let fret = 0; fret < 9; fret += 1) {
    shapes.push({
      role: `fret-${fret}`,
      layer: "far",
      alpha: 0.7 * fade,
      points: rect(408 + fret * 38, 302, 4, 30),
    });
  }

  // Tuning peg rotates cleanly with tension.
  shapes.push({
    role: "tuning-peg",
    layer: "near",
    alpha: 1,
    points: placed(rect(-5, -28, 10, 34), PEG_X + 26, 274, 1, off * 1.15),
  });
  shapes.push({
    role: "peg-knob",
    layer: "dye",
    alpha: 0.85,
    points: disc(PEG_X + 26, 274, 9, 14),
  });

  shapes.push(...stringPoints(frame.tension, harmony));

  return { shapes };
}

export const SITAR: SceneKind<SitarFrame> = {
  look: { ground: "none", sway: 0.5, pivot: [512, 312], dye: [0.91, 0.54, 0.2] },
  target: sitarTarget,
  puppets: sitarPuppets,
  transitionMs: (from, to) => Math.max(800, Math.abs(to.tension - from.tension) * 18),
  readout: (frame, { numbers, max }) =>
    `${numbers.format(Math.round(frame.tension))} / ${numbers.format(max)}`,
};

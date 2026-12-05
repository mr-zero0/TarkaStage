import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut } from "./motion";
import { type PuppetList, type Shape, almond, disc, moved, placed, rect } from "./puppet";

/** Kant's Moral Test (shared wooden bridge and lanterns) frame. */
export interface BridgeFrame extends StageFrame {
  /** Number of people taking shortcuts, 0 to 5. */
  cheaters: number;
  /** 0 = broken trust, 1 = whole universal rule. */
  rule: number;
}

const DECK_Y = 336;
const SLOTS = 5;
const START_X = 274;
const PLANK_W = 92;

export function bridgeTarget(
  params: Record<string, unknown> | null,
  slider: number | null,
): BridgeFrame {
  if (params === null) {
    return {
      light: 0.5,
      cheaters: 0,
      rule: 1,
      zoom: 1,
      camX: 512,
      camY: 320,
      lampX: 0.5,
      lampY: 0.36,
    };
  }
  const own = typeof params.cheaters === "number" ? params.cheaters : 0;
  const cheaters = Math.min(SLOTS, Math.max(0, slider ?? own));
  const integrity = 1 - cheaters / SLOTS;
  return {
    light: 0.4 + 0.6 * integrity,
    cheaters,
    rule: params.rule === true ? 1 : 0.7,
    zoom: 1,
    camX: 512,
    camY: 320,
    lampX: 0.5,
    lampY: 0.34 + 0.14 * (1 - integrity),
  };
}

export function bridgePuppets(frame: BridgeFrame): PuppetList {
  const shapes: Shape[] = [];

  // Stone abutments on both banks.
  shapes.push({
    role: "left-bank",
    layer: "near",
    alpha: 1,
    points: [96, 466, 96, 324, 276, 336, 266, 466],
  });
  shapes.push({
    role: "right-bank",
    layer: "near",
    alpha: 1,
    points: [748, 336, 928, 324, 928, 466, 758, 466],
  });

  // Top suspension rope softly framing the bridge.
  const sag = clamp01(frame.cheaters / SLOTS);
  shapes.push({
    role: "bridge-cable",
    layer: "far",
    alpha: 0.7 - 0.35 * sag,
    points: [268, 256, 512, 294 + 34 * sag, 756, 256, 756, 264, 512, 302 + 34 * sag, 268, 264],
  });

  // Five shared planks and lanterns: each cheater drops a plank and dims one lantern.
  const order = [2, 1, 3, 0, 4];
  for (let i = 0; i < SLOTS; i += 1) {
    const x = START_X + i * PLANK_W;
    const rank = order.indexOf(i);
    const drop = easeInOut(clamp01(frame.cheaters - rank));
    const plank = rect(x + 4, DECK_Y, PLANK_W - 8, 18);

    shapes.push({
      role: `plank-${i}`,
      layer: "near",
      alpha: 1 - drop * 0.75,
      points: moved(plank, 0, drop * 118, drop * 0.35),
    });

    // Post + lantern.
    const postX = x + PLANK_W / 2;
    shapes.push({
      role: `post-${i}`,
      layer: "near",
      alpha: 1 - drop * 0.6,
      points: rect(postX - 3, DECK_Y - 58, 6, 58),
    });
    if (drop < 0.85) {
      shapes.push({
        role: `lantern-${i}`,
        layer: "dye",
        alpha: 1 - drop,
        points: placed(
          almond(16 * (1 - drop * 0.3), 10 * (1 - drop * 0.3)),
          postX,
          DECK_Y - 70,
          1,
          -Math.PI / 2,
        ),
      });
    } else {
      shapes.push({
        role: `unlit-${i}`,
        layer: "far",
        alpha: 0.3,
        points: disc(postX, DECK_Y - 70, 5, 12),
      });
    }
  }

  return { shapes };
}

export const BRIDGE: SceneKind<BridgeFrame> = {
  look: { ground: "water", sway: 0.55, pivot: [512, 336], dye: [0.92, 0.56, 0.18] },
  target: bridgeTarget,
  puppets: bridgePuppets,
  transitionMs: (from, to) => Math.max(850, Math.abs(to.cheaters - from.cheaters) * 420),
  readout: (frame, { numbers, max }) =>
    `${numbers.format(Math.round(frame.cheaters))} / ${numbers.format(max)}`,
};

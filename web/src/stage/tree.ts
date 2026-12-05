import type { SceneKind } from "./kind";
import { type StageFrame, clamp01, easeInOut, easeOut } from "./motion";
import {
  type Layer,
  type PuppetList,
  type Shape,
  almond,
  arc,
  cloud,
  disc,
  limb,
  placed,
  rect,
  smooth,
} from "./puppet";

/** The Karma and Duty scene's frame. */
export interface TreeFrame extends StageFrame {
  /** 0 = the farmer has not come to the cloth, 1 = in place. */
  enter: number;
  /** 0 = a seed on the ground, 1 = the full tree. */
  growth: number;
  /** 0 to 1: the farmer lifts the pot and waters. */
  pour: number;
  /** 0 to 1: the farmer holds out a hand to feel the rain. */
  feel: number;
  /** 0 to 1: the farmer has turned from the tree and stepped away. */
  away: number;
  /** 0 to 1: the cloud stands over the field. */
  weather: number;
  /** How good the crop is: 0 = no fruit, 1 = a full crop. */
  fruit: number;
}

/** Feet and trunk meet the earth here, just under its top. */
const GROUND = 460;
const FARMER_X = 392;
const TREE_X = 540;

const TRUNK = 120;
/** Forks above the trunk. */
const LEVELS = 5;
/** Each branch is this much shorter, and this much thinner, than the one it grows from. */
const SHORTER = 0.72;
const THINNER = 0.7;
const LEAF = almond(13, 4.5);
const MANGO = arc(0, 0, 11, 15, 0, Math.PI * 2, 20);
/**
 * Every fifth twig bears a mango. They come in this order: the first two hang at the crown's
 * outer edge, one on each side, so a poor crop is seen against the lit cloth.
 */
const FRUIT_ORDER = [0, 1, 4, 2, 5, 3];
/** The crop the content calls "few": two small mangoes out of six. */
const FEW = 1 / 3;
const STEM = 20;
/** How far the farmer steps from the tree on turning away. */
const AWAY_STEP = 46;

/** A fixed number between 0 and 1 for each branch, so the tree is the same tree every time. */
function chance(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function treeShapes(shapes: Shape[], growth: number, fruit: number): void {
  // A young tree is small as well as bare: size sets how big, reach sets how many forks have begun.
  const size = 0.04 + 0.96 * growth ** 1.6;
  const reach = growth * (LEVELS + 2);
  const leafSize = 0.45 + 0.55 * size;
  const half = (level: number): number => Math.max(1.6, 13 * THINNER ** level * size);

  const leaf = (x: number, y: number, towards: number, scale: number): void => {
    if (scale > 0.02) {
      shapes.push({
        role: "leaf",
        layer: "near",
        alpha: 1,
        // The leaf's own long axis runs left to right; `towards` is measured from straight up.
        points: placed(
          LEAF,
          x + Math.sin(towards) * 13 * scale,
          y - Math.cos(towards) * 13 * scale,
          scale,
          towards - Math.PI / 2,
        ),
      });
    }
  };

  const branch = (
    level: number,
    id: number,
    x: number,
    y: number,
    angle: number,
    length: number,
  ): void => {
    const grown = clamp01(reach - level);
    if (grown <= 0) {
      return;
    }
    const endX = x + Math.sin(angle) * length * grown;
    const endY = y - Math.cos(angle) * length * grown;
    const across = [Math.cos(angle), Math.sin(angle)];
    const [wide, narrow] = [half(level), half(level + 1)];
    shapes.push({
      role: level === 0 ? "trunk" : "branch",
      layer: "near",
      alpha: 1,
      points: [
        x - across[0] * wide,
        y - across[1] * wide,
        x + across[0] * wide,
        y + across[1] * wide,
        endX + across[0] * narrow,
        endY + across[1] * narrow,
        endX - across[0] * narrow,
        endY - across[1] * narrow,
      ],
    });

    const next = level < LEVELS ? clamp01(reach - level - 1) : 0;
    // Leaves sit at the growing tips, and give way as the next fork grows out of them.
    for (const spread of [-0.75, 0, 0.75]) {
      leaf(endX, endY, angle + spread, leafSize * grown * (1 - next));
    }
    // More leaves along the thinner branches, so the crown fills in as it spreads.
    for (const along of level >= 2 ? [1 / 3, 2 / 3] : level === 1 ? [0.6] : []) {
      for (const spread of [-1.15, 1.15]) {
        leaf(
          x + (endX - x) * along,
          y + (endY - y) * along,
          angle + spread,
          leafSize * 0.85 * grown,
        );
      }
    }

    if (level < LEVELS) {
      const spread = 0.5 - level * 0.045;
      for (const side of [-1, 1]) {
        const child = id * 2 + (side < 0 ? 1 : 2);
        branch(
          level + 1,
          child,
          endX,
          endY,
          angle * 0.78 + side * (spread + (chance(child) - 0.5) * 0.22),
          length * (SHORTER + (chance(child + 0.5) - 0.5) * 0.1),
        );
      }
    } else if (id % 5 === 0) {
      // A poorer crop is fewer mangoes, and smaller ones.
      const ripe = clamp01(fruit * FRUIT_ORDER.length - FRUIT_ORDER[Math.floor(id / 5) % 6]);
      if (ripe > 0.01) {
        const scale = (0.6 + 0.4 * fruit) * (0.3 + 0.7 * ripe);
        // The stem keeps its length, so even a small mango hangs clear of the leaves.
        shapes.push({
          role: "stem",
          layer: "near",
          alpha: ripe,
          points: rect(endX - 1, endY, 2, STEM),
        });
        shapes.push({
          role: "fruit",
          layer: "dye",
          alpha: ripe,
          points: placed(MANGO, endX + 2, endY + STEM + 15 * scale, scale, 0.25),
        });
      }
    }
  };

  branch(0, 0, TREE_X, GROUND, 0, TRUNK * size);
}

/** The farmer, drawn around the feet and facing the tree. Each part is one outline. */
const FARMER_BODY = [
  limb([-5, -50, -6, -24, -7, -3], [7.5, 6, 4.5]),
  limb([6, -50, 8, -24, 10, -3], [7.5, 6, 4.5]),
  [-12, -4, 4, -4, 8, 0, -12, 0],
  [4, -4, 20, -4, 24, 0, 4, 0],
  // The dhoti, the shirt, the neck, the head with its nose, and the turban with its loose end.
  smooth([-12, -66, 0, -68, 13, -66, 17, -44, 19, -24, 2, -20, -15, -24, -14, -44]),
  smooth([-12, -98, 0, -102, 12, -98, 15, -82, 13, -64, 0, -62, -12, -64, -14, -82]),
  rect(-4, -106, 8, 8),
  disc(1, -112, 10, 20),
  [10, -114, 15, -110, 10, -107],
  smooth([-13, -112, -14, -121, -6, -130, 6, -131, 15, -124, 15, -115, 2, -110]),
  [-12, -116, -19, -103, -11, -106],
];
const SHOULDER = [5, -94];
/** Elbow and hand for each pose: arm down, hand held out, and holding the pot. */
const ARM = { down: [7, -70, 9, -48], out: [20, -76, 44, -82], pot: [20, -74, 40, -70] };
const POT_PARTS = [disc(0, 0, 13, 20), rect(-5.5, -20, 11, 9), rect(-8.5, -23, 17, 4)];
const POT = { down: [40, -13], up: [50, -72], tilt: 1.05 };
/** The water's path from the tilted pot's mouth to the ground, beside the trunk. */
const WATER = limb([70, -83, 82, -68, 93, -45, 100, -20, 104, -2], [2, 2.4, 2.8, 3.2, 3.4]);
const SEED = almond(9, 5);

function farmerShapes(shapes: Shape[], frame: TreeFrame): void {
  const arrived = easeInOut(clamp01(frame.enter));
  if (arrived <= 0) {
    return;
  }
  // A puppet brought up to the cloth: first a wide soft shadow, then a sharp one.
  const layers: [Layer, number][] = [
    ["far", arrived * (1 - arrived) * 2.4],
    ["near", arrived],
  ];
  const put = (role: string, points: number[], alpha = 1): void => {
    for (const [layer, strength] of layers) {
      if (strength * alpha > 0) {
        shapes.push({ role, layer, alpha: strength * alpha, points });
      }
    }
  };
  const lift = easeInOut(clamp01(frame.pour));
  const reach = easeInOut(clamp01(frame.feel));
  const pose = (index: number): number =>
    ARM.down[index] +
    (ARM.out[index] - ARM.down[index]) * reach +
    (ARM.pot[index] - ARM.down[index]) * lift;
  const turned = easeInOut(clamp01(frame.away));
  // A flat puppet turns round by flipping: its shadow thins to a line, then widens facing the
  // other way.
  const stand = (part: number[]): number[] =>
    part.map((value, index) =>
      index % 2 === 0
        ? FARMER_X - AWAY_STEP * turned + value * (1 - 2 * turned)
        : GROUND + value,
    );

  for (const part of FARMER_BODY) {
    put("farmer", stand(part));
  }
  put("farmer", stand(limb([...SHOULDER, pose(0), pose(1), pose(2), pose(3)], [6, 5, 4.5])));
  for (const part of POT_PARTS) {
    put(
      "pot",
      placed(
        part,
        FARMER_X + POT.down[0] + (POT.up[0] - POT.down[0]) * lift,
        GROUND + POT.down[1] + (POT.up[1] - POT.down[1]) * lift,
        1,
        POT.tilt * lift,
      ),
    );
  }
  put("water", placed(WATER, FARMER_X, GROUND), clamp01((frame.pour - 0.8) / 0.2));

  // The seed lies on the ground, then goes under as the first shoot comes up.
  const planted = clamp01(frame.growth / 0.05);
  put("seed", placed(SEED, TREE_X, GROUND - 12 + planted * 10, 1, 0.3), 1 - planted);
}

export function treeTarget(params: Record<string, unknown> | null, slider: number | null): TreeFrame {
  const sun = { lampX: 0.5, lampY: 0.4 };
  if (params === null) {
    return {
      light: 0.45,
      zoom: 1,
      camX: 512,
      camY: 290,
      ...sun,
      rain: 0,
      enter: 0,
      growth: 0,
      pour: 0,
      feel: 0,
      away: 0,
      weather: 0,
      fruit: 0,
    };
  }
  const growth = clamp01(slider ?? (typeof params.growth === "number" ? params.growth : 0));
  const weather = params.weather === true ? 1 : 0;
  // The content may say what the farmer does. Left unsaid, the farmer's part is the work:
  // watering whatever is growing, and holding out a hand when it rains instead.
  const farmer =
    typeof params.farmer === "string"
      ? params.farmer
      : weather === 1
        ? "feels"
        : growth > 0
          ? "waters"
          : "waits";
  const frame: TreeFrame = {
    light: 1,
    // The camera pulls back as the tree grows, so the farmer and the whole tree stay in view.
    zoom: 1.7 - 0.7 * growth,
    camX: 470 + 42 * growth,
    camY: 392 - 102 * growth,
    ...sun,
    rain: weather,
    enter: 1,
    growth,
    pour: farmer === "waters" ? 1 : 0,
    feel: farmer === "feels" || farmer === "asks" ? 1 : 0,
    away: farmer === "leaves" ? 1 : 0,
    weather,
    fruit: params.fruit === true ? 1 : params.fruit === "few" ? FEW : 0,
  };
  if (weather === 0) {
    return frame;
  }
  // Rain from a cloud on one side, the sun still out on the other.
  return { ...frame, zoom: Math.min(frame.zoom, 1.12), camX: 470, camY: 268, lampX: 0.64, lampY: 0.34 };
}

function transitionMs(from: TreeFrame, to: TreeFrame): number {
  if (from.enter !== to.enter) {
    return 2600;
  }
  const grew = Math.abs(to.growth - from.growth);
  return grew > 0 ? 1200 + 3200 * grew : 1500;
}

export function treePuppets(frame: TreeFrame): PuppetList {
  const shapes: Shape[] = [];

  if (frame.weather > 0) {
    const x = 300 - (1 - easeOut(clamp01(frame.weather))) * 70;
    shapes.push({ role: "cloud", layer: "far", alpha: frame.weather, points: cloud(x, 150, 0.85) });
  }
  if (frame.growth > 0) {
    treeShapes(shapes, clamp01(frame.growth), clamp01(frame.fruit));
  }
  farmerShapes(shapes, frame);

  return { shapes };
}

export const TREE: SceneKind<TreeFrame> = {
  look: { ground: "earth", sway: 0.4, pivot: [TREE_X, 470], dye: [0.92, 0.38, 0.12] },
  target: treeTarget,
  puppets: treePuppets,
  transitionMs,
  readout: (frame, { percent }) => percent.format(clamp01(frame.growth)),
};

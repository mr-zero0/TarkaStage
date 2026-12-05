import { expect, test } from "vitest";

import { type PuppetList, type Shape, WORLD } from "./puppet";
import { FOCUS } from "./renderer";
import { TREE, type TreeFrame } from "./tree";

const scene = (params: Record<string, unknown>, slider: number | null = null): TreeFrame =>
  TREE.target(params, slider);

const GITA = scene({ growth: 0 });
const YOUR_PART = scene({ growth: 0.3 });
const NOT_YOUR_PART = scene({ growth: 0.7, weather: true });
const LESSON = scene({ growth: 1, fruit: true });
/** The second scene, with its slider at this value. */
const grown = (growth: number): TreeFrame => scene({ growth: 0.3 }, growth);
const STEPS = Array.from({ length: 11 }, (_value, index) => index / 10);

const withRoles = (list: PuppetList, ...roles: string[]): Shape[] =>
  list.shapes.filter((shape) => roles.includes(shape.role));
const tree = (list: PuppetList): Shape[] => withRoles(list, "trunk", "branch", "leaf");
const worker = (list: PuppetList): Shape[] => withRoles(list, "farmer", "pot", "water");

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function box(shapes: Shape[]): Box {
  const xs = shapes.flatMap((shape) => shape.points.filter((_value, index) => index % 2 === 0));
  const ys = shapes.flatMap((shape) => shape.points.filter((_value, index) => index % 2 === 1));
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

const height = (shapes: Shape[]): number => box(shapes).bottom - box(shapes).top;

const apart = (a: Box, b: Box): boolean =>
  a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;

function inside(x: number, y: number, polygon: number[]): boolean {
  let hit = false;
  for (let i = 0, j = polygon.length - 2; i < polygon.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [polygon[i], polygon[i + 1], polygon[j], polygon[j + 1]];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      hit = !hit;
    }
  }
  return hit;
}

const turn = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
  Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));

function edgesCross(a: number[], b: number[]): boolean {
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
    for (let k = 0, l = b.length - 2; k < b.length; l = k, k += 2) {
      if (
        turn(a[j], a[j + 1], a[i], a[i + 1], b[l], b[l + 1]) !==
          turn(a[j], a[j + 1], a[i], a[i + 1], b[k], b[k + 1]) &&
        turn(b[l], b[l + 1], b[k], b[k + 1], a[j], a[j + 1]) !==
          turn(b[l], b[l + 1], b[k], b[k + 1], a[i], a[i + 1])
      ) {
        return true;
      }
    }
  }
  return false;
}

/** True when the two outlines overlap: their edges cross, or one lies inside the other. */
function touches(a: Shape, b: Shape): boolean {
  if (apart(box([a]), box([b]))) {
    return false;
  }
  return (
    edgesCross(a.points, b.points) ||
    inside(a.points[0], a.points[1], b.points) ||
    inside(b.points[0], b.points[1], a.points)
  );
}

test("before the first scene the lamp is low and the cloth is empty", () => {
  const intro = TREE.target(null, null);

  expect(intro.light).toBeLessThan(0.6);
  expect(TREE.puppets(intro).shapes).toHaveLength(0);
});

test("the first scene shows the farmer, a pot and a seed on the ground, and no tree yet", () => {
  const list = TREE.puppets(GITA);

  expect(withRoles(list, "farmer").length).toBeGreaterThan(0);
  expect(withRoles(list, "pot").length).toBeGreaterThan(0);
  expect(withRoles(list, "seed")).toHaveLength(1);
  expect(tree(list)).toHaveLength(0);
  expect(withRoles(list, "water")).toHaveLength(0);
  expect(GITA.zoom).toBeGreaterThan(1.4);
});

test("the tree comes up where the seed lay, and the seed is gone into the ground", () => {
  const seed = box(withRoles(TREE.puppets(GITA), "seed"));
  const sapling = TREE.puppets(YOUR_PART);
  const trunk = box(withRoles(sapling, "trunk"));

  expect((seed.left + seed.right) / 2).toBeGreaterThan(trunk.left);
  expect((seed.left + seed.right) / 2).toBeLessThan(trunk.right);
  expect(withRoles(sapling, "seed")).toHaveLength(0);
});

test("a sapling is shorter than the farmer, and the full tree is more than twice as tall", () => {
  const farmer = height(withRoles(TREE.puppets(LESSON), "farmer"));

  expect(height(tree(TREE.puppets(YOUR_PART)))).toBeLessThan(farmer);
  expect(height(tree(TREE.puppets(LESSON)))).toBeGreaterThan(2 * farmer);
});

test("the tree only gets taller as growth rises", () => {
  const heights = STEPS.slice(1).map((growth) => height(tree(TREE.puppets(grown(growth)))));

  for (let index = 1; index < heights.length; index += 1) {
    expect(heights[index]).toBeGreaterThan(heights[index - 1]);
  }
});

test("the camera pulls back so the farmer and the whole tree stay in view at any growth", () => {
  for (const frame of [...STEPS.map(grown), NOT_YOUR_PART, LESSON]) {
    const view = box(withRoles(TREE.puppets(frame), "farmer", "trunk", "branch", "leaf", "fruit", "cloud"));
    const halfWidth = FOCUS.width / 2 / frame.zoom;
    const halfHeight = FOCUS.height / 2 / frame.zoom;

    expect(Number.isFinite(view.left)).toBe(true);
    expect(view.left).toBeGreaterThanOrEqual(frame.camX - halfWidth);
    expect(view.right).toBeLessThanOrEqual(frame.camX + halfWidth);
    expect(view.top).toBeGreaterThanOrEqual(frame.camY - halfHeight);
    expect(view.bottom).toBeLessThanOrEqual(frame.camY + halfHeight);
  }
});

test("the farmer waters while the tree grows in fair weather, and holds out a hand in the rain", () => {
  const idle = box(withRoles(TREE.puppets(GITA), "farmer"));
  const inRain = TREE.puppets(NOT_YOUR_PART);

  expect(withRoles(TREE.puppets(YOUR_PART), "water").length).toBeGreaterThan(0);
  expect(withRoles(TREE.puppets(LESSON), "water").length).toBeGreaterThan(0);
  expect(withRoles(inRain, "water")).toHaveLength(0);
  expect(box(withRoles(inRain, "farmer")).right).toBeGreaterThan(idle.right + 10);
});

test("the cloud and the rain come only with the weather", () => {
  const cloud = withRoles(TREE.puppets(NOT_YOUR_PART), "cloud");

  expect(NOT_YOUR_PART.rain).toBe(1);
  expect(cloud.length).toBeGreaterThan(0);
  expect(cloud.every((shape) => shape.layer === "far")).toBe(true);
  for (const frame of [GITA, YOUR_PART, LESSON]) {
    expect(frame.rain).toBe(0);
    expect(withRoles(TREE.puppets(frame), "cloud")).toHaveLength(0);
  }
});

test("fruit hangs only when the scene says so: dyed, inside the crown, on the same tree", () => {
  const bare = TREE.puppets(scene({ growth: 1 }));
  const laden = TREE.puppets(LESSON);
  const fruit = withRoles(laden, "fruit");
  const crown = box(withRoles(laden, "leaf"));

  expect(fruit.length).toBeGreaterThanOrEqual(5);
  expect(fruit.every((shape) => shape.layer === "dye")).toBe(true);
  expect(box(fruit).left).toBeGreaterThan(crown.left);
  expect(box(fruit).right).toBeLessThan(crown.right);
  expect(box(fruit).top).toBeGreaterThan(crown.top);
  expect(withRoles(bare, "fruit")).toHaveLength(0);
  expect(tree(laden)).toEqual(tree(bare));
});

test("the tree never touches the farmer, the pot or the water, so their shadows stay apart", () => {
  for (const frame of [...STEPS.map(grown), NOT_YOUR_PART, LESSON]) {
    const list = TREE.puppets(frame);
    const plant = [...tree(list), ...withRoles(list, "fruit")];

    expect(worker(list).length).toBeGreaterThan(0);
    expect(worker(list).some((part) => plant.some((shape) => touches(part, shape)))).toBe(false);
  }
});

const POOR_CROP = { growth: 1, fruit: "few" };
const ASKED = scene({ ...POOR_CROP, farmer: "asks" });
const STOPS = scene({ ...POOR_CROP, farmer: "leaves" });
const TENDS = scene({ ...POOR_CROP, farmer: "waters" });
const width = (shape: Shape): number => box([shape]).right - box([shape]).left;

test("a poor crop hangs fewer and smaller fruit than a full one", () => {
  const full = withRoles(TREE.puppets(LESSON), "fruit");
  const poor = withRoles(TREE.puppets(TENDS), "fruit");

  expect(poor.length).toBeGreaterThan(0);
  expect(poor.length).toBeLessThan(full.length);
  expect(Math.max(...poor.map(width))).toBeLessThan(Math.min(...full.map(width)));
});

test("asked what to do, the farmer holds out a hand and does not water", () => {
  const idle = box(withRoles(TREE.puppets(GITA), "farmer"));
  const list = TREE.puppets(ASKED);

  expect(withRoles(list, "water")).toHaveLength(0);
  expect(box(withRoles(list, "farmer")).right).toBeGreaterThan(idle.right + 10);
});

test("the farmer who stops turns from the tree, steps away and leaves the pot where it stood", () => {
  const list = TREE.puppets(STOPS);
  const stays = box(withRoles(TREE.puppets(TENDS), "farmer"));
  const goes = box(withRoles(list, "farmer"));

  expect(withRoles(list, "water")).toHaveLength(0);
  expect(goes.left).toBeLessThan(stays.left - 20);
  expect(goes.right).toBeLessThan(stays.right);
  expect(withRoles(list, "pot")).toEqual(withRoles(TREE.puppets(ASKED), "pot"));
});

test("the farmer who tends again waters the tree", () => {
  expect(withRoles(TREE.puppets(TENDS), "water").length).toBeGreaterThan(0);
});

test("the question and its two answers show three different farmers by the same tree", () => {
  const lists = [ASKED, STOPS, TENDS].map((frame) => TREE.puppets(frame));
  const farmers = lists.map((list) => JSON.stringify(worker(list)));
  const plants = lists.map((list) => JSON.stringify([...tree(list), ...withRoles(list, "fruit")]));

  expect(new Set(farmers).size).toBe(3);
  expect(new Set(plants).size).toBe(1);
});

test("the challenge pictures keep the stage's rules: in view, inside the mask, shadows apart", () => {
  for (const frame of [ASKED, STOPS, TENDS]) {
    const list = TREE.puppets(frame);
    const view = box(withRoles(list, "farmer", "pot", "trunk", "branch", "leaf", "fruit"));
    const all = box(list.shapes);
    const plant = [...tree(list), ...withRoles(list, "fruit")];

    expect(view.left).toBeGreaterThanOrEqual(frame.camX - FOCUS.width / 2 / frame.zoom);
    expect(view.right).toBeLessThanOrEqual(frame.camX + FOCUS.width / 2 / frame.zoom);
    expect(view.top).toBeGreaterThanOrEqual(frame.camY - FOCUS.height / 2 / frame.zoom);
    expect(view.bottom).toBeLessThanOrEqual(frame.camY + FOCUS.height / 2 / frame.zoom);
    expect(all.left).toBeGreaterThanOrEqual(0);
    expect(all.right).toBeLessThanOrEqual(WORLD.width);
    expect(all.bottom).toBeLessThanOrEqual(WORLD.height);
    expect(worker(list).some((part) => plant.some((shape) => touches(part, shape)))).toBe(false);
  }
});

test("the slider value wins over the scene's own growth", () => {
  expect(YOUR_PART.growth).toBeCloseTo(0.3);
  expect(grown(0.8).growth).toBeCloseTo(0.8);
});

test("nothing reaches past the edge of the mask, where it would be cut off", () => {
  for (const frame of [...STEPS.map(grown), GITA, NOT_YOUR_PART, LESSON, { ...GITA, enter: 0.5 }]) {
    const reach = box(TREE.puppets(frame).shapes);

    expect(Number.isFinite(reach.left)).toBe(true);
    expect(reach.left).toBeGreaterThanOrEqual(0);
    expect(reach.right).toBeLessThanOrEqual(WORLD.width);
    expect(reach.top).toBeGreaterThanOrEqual(0);
    expect(reach.bottom).toBeLessThanOrEqual(WORLD.height);
  }
});

test("the readout is the tree's growth, as a percentage", () => {
  const format = {
    numbers: new Intl.NumberFormat("en"),
    percent: new Intl.NumberFormat("en", { style: "percent" }),
    max: 1,
  };

  expect(TREE.readout(grown(0.3), format)).toBe("30%");
});

test("growing further takes longer", () => {
  expect(TREE.transitionMs(GITA, YOUR_PART)).toBeLessThan(TREE.transitionMs(GITA, LESSON));
});

import { expect, test } from "vitest";

import { FOCUS } from "./renderer";
import {
  PLANKS,
  type PuppetList,
  type Shape,
  WORLD,
  replacementRank,
  shipPuppets,
  shipTarget,
  transitionMs,
} from "./ship";

const REST = shipTarget({ new_planks: 0 }, null);

const withRole = (list: PuppetList, role: string): Shape[] =>
  list.shapes.filter((shape) => shape.role === role);

const ys = (shape: Shape): number[] => shape.points.filter((_value, index) => index % 2 === 1);
const xs = (shape: Shape): number[] => shape.points.filter((_value, index) => index % 2 === 0);

test("before the first scene the lamp is low and the ship is out of sight", () => {
  const intro = shipTarget(null, null);

  expect(intro.light).toBeLessThan(0.6);
  expect(shipPuppets(intro).shapes.every((shape) => Math.min(...ys(shape)) > WORLD.height)).toBe(
    true,
  );
});

test("the first scene shows the whole ship at rest, every plank old", () => {
  const list = shipPuppets(REST);

  expect(REST).toMatchObject({ light: 1, enter: 1, zoom: 1, newPlanks: 0, second: 0 });
  expect(withRole(list, "plank-old")).toHaveLength(30);
  expect(withRole(list, "plank-new")).toHaveLength(0);
  expect(withRole(list, "mast")).toHaveLength(1);
});

test("one new plank brings the puppet closer to the lamp, centred on that plank", () => {
  const frame = shipTarget({ new_planks: 1 }, null);
  const [fresh, ...others] = withRole(shipPuppets(frame), "plank-new");

  expect(others).toHaveLength(0);
  expect(frame.zoom).toBeGreaterThan(1.5);
  expect(frame.camX).toBeGreaterThan(Math.min(...xs(fresh)));
  expect(frame.camX).toBeLessThan(Math.max(...xs(fresh)));
  expect(frame.camY).toBeGreaterThan(Math.min(...ys(fresh)));
  expect(frame.camY).toBeLessThan(Math.max(...ys(fresh)));
});

test("every new plank is dyed and has a peg hole, so colour is not the only cue", () => {
  const list = shipPuppets(shipTarget({ new_planks: 30 }, null));
  const fresh = withRole(list, "plank-new");

  expect(fresh).toHaveLength(30);
  expect(fresh.every((shape) => shape.layer === "dye" && shape.hole !== undefined)).toBe(true);
  expect(withRole(list, "plank-old")).toHaveLength(0);
});

test("old planks are opaque puppets with no hole", () => {
  const old = withRole(shipPuppets(REST), "plank-old");

  expect(old.every((shape) => shape.layer === "near" && shape.hole === undefined)).toBe(true);
});

test("the slider value wins over the scene's own plank count", () => {
  const frame = shipTarget({ new_planks: 30 }, 12);

  expect(frame.newPlanks).toBe(12);
  expect(withRole(shipPuppets(frame), "plank-new")).toHaveLength(12);
  expect(withRole(shipPuppets(frame), "plank-old")).toHaveLength(18);
});

test("planks are replaced in one fixed order that covers every plank once", () => {
  const ranks = Array.from({ length: PLANKS }, (_value, slot) => replacementRank(slot));

  expect([...ranks].sort((a, b) => a - b)).toEqual(
    Array.from({ length: PLANKS }, (_value, index) => index),
  );
});

test("a plank in mid-swap is leaving, then arriving, never both", () => {
  const leaving = shipPuppets({ ...REST, newPlanks: 0.25 });
  const arriving = shipPuppets({ ...REST, newPlanks: 0.75 });

  expect(withRole(leaving, "plank-old")).toHaveLength(29);
  expect(withRole(leaving, "plank-new")).toHaveLength(0);
  expect(withRole(leaving, "plank-leaving")).toHaveLength(1);
  expect(withRole(leaving, "plank-leaving")[0].alpha).toBeGreaterThan(0);
  expect(withRole(leaving, "plank-leaving")[0].alpha).toBeLessThan(1);

  expect(withRole(arriving, "plank-leaving")).toHaveLength(0);
  expect(withRole(arriving, "plank-new")).toHaveLength(1);
  expect(withRole(arriving, "plank-new")[0].alpha).toBeLessThan(1);
});

test("the second ship is built from thirty old planks and stays on the screen", () => {
  const frame = shipTarget({ new_planks: 30, second_ship: true }, null);
  const planks = withRole(shipPuppets(frame), "second-plank");

  expect(frame.zoom).toBeLessThan(1);
  expect(planks).toHaveLength(30);
  expect(planks.every((shape) => shape.layer === "far")).toBe(true);
  expect(
    planks.every(
      (shape) =>
        Math.min(...xs(shape)) >= 0 &&
        Math.max(...xs(shape)) <= WORLD.width &&
        Math.min(...ys(shape)) >= 0 &&
        Math.max(...ys(shape)) <= WORLD.height,
    ),
  ).toBe(true);
  expect(withRole(shipPuppets(REST), "second-plank")).toHaveLength(0);
});

const TWO_SHIPS = { new_planks: 30, second_ship: true };
/** The two-ship view after the reader picks an answer. */
const lookingAt = (ship: string) => shipTarget({ ...TWO_SHIPS, look_at: ship }, null);

function reach(shapes: Shape[]) {
  const [allX, allY] = [shapes.flatMap(xs), shapes.flatMap(ys)];
  return {
    left: Math.min(...allX),
    right: Math.max(...allX),
    top: Math.min(...allY),
    bottom: Math.max(...allY),
  };
}

test("picking the repaired ship turns the camera to it and leaves the other ship far off", () => {
  const frame = lookingAt("repaired");
  const list = shipPuppets(frame);
  const hull = reach(withRole(list, "plank-new"));

  expect(frame.zoom).toBeGreaterThan(shipTarget(TWO_SHIPS, null).zoom);
  expect(frame.camX).toBeGreaterThan(hull.left);
  expect(frame.camX).toBeLessThan(hull.right);
  expect(withRole(list, "second-plank")).toHaveLength(30);
  expect(withRole(list, "second-plank").every((shape) => shape.layer === "far")).toBe(true);
});

test("picking the ship of old planks brings it up to the cloth and turns the camera to it", () => {
  const frame = lookingAt("rebuilt");
  const planks = withRole(shipPuppets(frame), "second-plank");
  const hull = reach(planks);

  expect(planks).toHaveLength(30);
  expect(planks.every((shape) => shape.layer === "near")).toBe(true);
  expect(frame.zoom).toBeGreaterThan(shipTarget(TWO_SHIPS, null).zoom);
  expect(frame.camX).toBeGreaterThan(hull.left);
  expect(frame.camX).toBeLessThan(hull.right);
  expect(Math.abs(frame.camY - hull.top)).toBeLessThan(FOCUS.height / 2 / frame.zoom);
});

test("no single answer shows both ships sharp, in one view", () => {
  const frame = lookingAt("both");
  const list = shipPuppets(frame);
  const both = reach(
    ["plank-new", "second-plank", "mast", "sail", "second-mast", "second-sail"].flatMap((role) =>
      withRole(list, role),
    ),
  );

  expect(withRole(list, "second-plank").every((shape) => shape.layer === "near")).toBe(true);
  expect(both.left).toBeGreaterThanOrEqual(frame.camX - FOCUS.width / 2 / frame.zoom);
  expect(both.right).toBeLessThanOrEqual(frame.camX + FOCUS.width / 2 / frame.zoom);
  expect(both.top).toBeGreaterThanOrEqual(frame.camY - FOCUS.height / 2 / frame.zoom);
  expect(both.bottom).toBeLessThanOrEqual(frame.camY + FOCUS.height / 2 / frame.zoom);
});

test("the question and each answer are four different pictures", () => {
  const frames = [shipTarget(TWO_SHIPS, null), ...["repaired", "rebuilt", "both"].map(lookingAt)];

  expect(new Set(frames.map((frame) => JSON.stringify(frame))).size).toBe(4);
});

test("a place to look that the scene does not know leaves the two-ship view as it was", () => {
  expect(lookingAt("elsewhere")).toEqual(shipTarget(TWO_SHIPS, null));
});

test("a bigger change takes longer, and building the second ship takes longest", () => {
  const one = shipTarget({ new_planks: 1 }, null);
  const all = shipTarget({ new_planks: 30 }, null);
  const two = shipTarget({ new_planks: 30, second_ship: true }, null);

  expect(transitionMs(REST, one)).toBeLessThan(transitionMs(one, all));
  expect(transitionMs(one, all)).toBeLessThanOrEqual(transitionMs(all, two));
});

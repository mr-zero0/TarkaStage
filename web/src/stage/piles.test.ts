import { expect, test } from "vitest";

import { PILES, type PilesFrame } from "./piles";
import { type PuppetList, type Shape, WORLD } from "./puppet";

const MINE = ["eye", "signpost", "hand"];
const NOT_MINE = ["heart", "house", "speech"];
const ALL = [...MINE, ...NOT_MINE];

const scene = (params: Record<string, unknown>, slider: number | null = null): PilesFrame =>
  PILES.target(params, slider);

const TEST = scene({ sorted: 0 });
const UP_TO_YOU = scene({ sorted: 3 });
const NOT_UP_TO_YOU = scene({ sorted: 6 });
/** The last scene, with its slider at this percentage. */
const effort = (percent: number): PilesFrame => scene({ sorted: 6, effort_on_mine: 50 }, percent);

const withRole = (list: PuppetList, role: string): Shape[] =>
  list.shapes.filter((shape) => shape.role === role);
const worry = (list: PuppetList, name: string): Shape[] => withRole(list, `worry:${name}`);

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

const middle = (shapes: Shape[]): number => (box(shapes).left + box(shapes).right) / 2;

const apart = (a: Box, b: Box): boolean =>
  a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;

function allApart(list: PuppetList, names: string[]): boolean {
  const boxes = names.map((name) => box(worry(list, name)));
  return (
    boxes.every((one) => Number.isFinite(one.left)) &&
    boxes.every((one, index) => boxes.slice(index + 1).every((other) => apart(one, other)))
  );
}

test("before the first scene the lamp is low and the cloth is empty", () => {
  const intro = PILES.target(null, null);

  expect(intro.light).toBeLessThan(0.6);
  expect(PILES.puppets(intro).shapes).toHaveLength(0);
});

test("the first scene shows six worries close together, with no hand and no cloud yet", () => {
  const list = PILES.puppets(TEST);
  const pile = box(ALL.flatMap((name) => worry(list, name)));

  expect(ALL.every((name) => worry(list, name).length > 0)).toBe(true);
  expect(pile.right - pile.left).toBeLessThan(300);
  expect(TEST.camX).toBeGreaterThan(pile.left);
  expect(TEST.camX).toBeLessThan(pile.right);
  expect(TEST.camY).toBeGreaterThan(pile.top);
  expect(TEST.camY).toBeLessThan(pile.bottom);
  expect(withRole(list, "hand")).toHaveLength(0);
  expect(withRole(list, "cloud")).toHaveLength(0);
});

test("worries in the pile stand apart, so no shadow hides another", () => {
  expect(allApart(PILES.puppets(TEST), ALL)).toBe(true);
});

test("three sorted: the eye, the signpost and the hand stand in the open hand, the rest wait", () => {
  const before = PILES.puppets(TEST);
  const list = PILES.puppets(UP_TO_YOU);
  const palm = box(withRole(list, "hand"));

  expect(withRole(list, "hand").every((shape) => shape.layer === "near")).toBe(true);
  for (const name of MINE) {
    const at = box(worry(list, name));
    expect(at.left).toBeGreaterThan(palm.left);
    expect(at.right).toBeLessThan(palm.right);
    // Standing on the palm: its foot is below the thumb's tip and above the back of the hand.
    expect(at.bottom).toBeGreaterThan(palm.top);
    expect(at.bottom).toBeLessThan(palm.bottom);
  }
  for (const name of NOT_MINE) {
    expect(worry(list, name)).toEqual(worry(before, name));
  }
  expect(withRole(list, "cloud")).toHaveLength(0);
});

test("all sorted: the heart, the house and the speech bubbles rest on a cloud further from the cloth", () => {
  const list = PILES.puppets(NOT_UP_TO_YOU);
  const cloud = withRole(list, "cloud");
  const body = box(cloud);

  expect(cloud.length).toBeGreaterThan(0);
  expect(cloud.every((shape) => shape.layer === "far")).toBe(true);
  for (const name of NOT_MINE) {
    const shapes = worry(list, name);
    expect(middle(shapes)).toBeGreaterThan(body.left);
    expect(middle(shapes)).toBeLessThan(body.right);
    expect(box(shapes).top).toBeLessThan(body.top);
    expect(box(shapes).bottom).toBeGreaterThan(body.top);
    // Hazier than the worries in the hand: part of each shadow is thrown from further back.
    expect(shapes.some((shape) => shape.layer === "far")).toBe(true);
  }
  for (const name of MINE) {
    expect(worry(list, name).every((shape) => shape.layer === "near")).toBe(true);
  }
});

test("worries are sorted one after another", () => {
  const before = PILES.puppets(TEST);
  const early = PILES.puppets({ ...UP_TO_YOU, sorted: 1 });

  expect(worry(early, "eye")).not.toEqual(worry(before, "eye"));
  expect(worry(early, "hand")).toEqual(worry(before, "hand"));
});

test("all effort on what is up to you: the lamp stands on the hand's side, those worries grow and glow", () => {
  const none = effort(0);
  const all = effort(100);
  const list = PILES.puppets(all);
  const handSide = Math.sign(middle(withRole(list, "hand")) - all.camX);

  expect(handSide).not.toBe(0);
  expect(Math.sign((all.lampX ?? 0.5) - 0.5)).toBe(handSide);
  expect(Math.sign((none.lampX ?? 0.5) - 0.5)).toBe(-handSide);
  for (const name of MINE) {
    const small = box(worry(PILES.puppets(none), name));
    const large = box(worry(list, name));
    expect(large.right - large.left).toBeGreaterThan(small.right - small.left);
  }
  expect(withRole(list, "glow")).toHaveLength(MINE.length);
  expect(withRole(list, "glow").every((shape) => shape.layer === "dye")).toBe(true);
  expect(withRole(PILES.puppets(none), "glow")).toHaveLength(0);
});

test("worries in the hand stand apart even at their largest", () => {
  expect(allApart(PILES.puppets(effort(100)), MINE)).toBe(true);
});

test("effort changes nothing about the worries on the cloud", () => {
  const none = PILES.puppets(effort(0));
  const all = PILES.puppets(effort(100));

  for (const name of NOT_MINE) {
    expect(worry(all, name).length).toBeGreaterThan(0);
    expect(worry(all, name)).toEqual(worry(none, name));
  }
});

test("the slider value wins over the scene's own effort", () => {
  expect(scene({ sorted: 6, effort_on_mine: 50 }).effort).toBeCloseTo(0.5);
  expect(effort(80).effort).toBeCloseTo(0.8);
});

test("scenes that do not weigh effort keep the lamp in the middle and show no glow", () => {
  expect(UP_TO_YOU.lampX).toBe(0.5);
  expect(NOT_UP_TO_YOU.lampX).toBe(0.5);
  expect(withRole(PILES.puppets(NOT_UP_TO_YOU), "glow")).toHaveLength(0);
});

test("nothing reaches past the edge of the mask, where it would be cut off", () => {
  const frames = [
    TEST,
    { ...UP_TO_YOU, sorted: 0.3 },
    { ...UP_TO_YOU, sorted: 1.5 },
    UP_TO_YOU,
    { ...NOT_UP_TO_YOU, sorted: 4.5 },
    NOT_UP_TO_YOU,
    effort(0),
    effort(100),
  ];

  for (const frame of frames) {
    const reach = box(PILES.puppets(frame).shapes);
    expect(Number.isFinite(reach.left)).toBe(true);
    expect(reach.left).toBeGreaterThanOrEqual(0);
    expect(reach.right).toBeLessThanOrEqual(WORLD.width);
    expect(reach.top).toBeGreaterThanOrEqual(0);
    expect(reach.bottom).toBeLessThanOrEqual(WORLD.height);
  }
});

test("the readout is the share of effort, as a percentage", () => {
  const format = {
    numbers: new Intl.NumberFormat("en"),
    percent: new Intl.NumberFormat("en", { style: "percent" }),
    max: 100,
  };

  expect(PILES.readout(effort(80), format)).toBe("80%");
});

test("sorting worries takes longer than looking around", () => {
  expect(PILES.transitionMs(TEST, UP_TO_YOU)).toBeGreaterThan(
    PILES.transitionMs(NOT_UP_TO_YOU, effort(50)),
  );
});

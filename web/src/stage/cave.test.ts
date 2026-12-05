import { expect, test } from "vitest";

import { CAVE, caveTarget } from "./cave";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("opening keeps the cave dim and watchers seated", () => {
  const frame = caveTarget(null, null);

  expect(frame.light).toBeLessThan(0.5);
  expect(frame.daylight).toBe(0);
  expect(frame.freed).toBe(0);
});

test("increasing daylight brightens the lamp and frees the watcher", () => {
  const dark = caveTarget({ daylight: 0, freed: false }, null);
  const bright = caveTarget({ daylight: 60, freed: true }, 100);

  expect(bright.daylight).toBe(100);
  expect(bright.freed).toBe(1);
  expect(bright.light).toBeGreaterThan(dark.light);
  expect((bright.lampX ?? 0)).toBeGreaterThan(dark.lampX ?? 0);
});

test("puppets produce distinct shapes in darkness and daylight", () => {
  const darkShapes = CAVE.puppets(caveTarget({ daylight: 0, freed: false }, null)).shapes;
  const brightShapes = CAVE.puppets(caveTarget({ daylight: 100, freed: true }, null)).shapes;

  expect(darkShapes.length).toBeGreaterThan(4);
  expect(brightShapes.length).toBeGreaterThan(4);
  expect(darkShapes).not.toEqual(brightShapes);
  expect(CAVE.readout(caveTarget({ daylight: 60, freed: true }, null), format)).toBe("60%");
});

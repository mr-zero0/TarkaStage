import { expect, test } from "vitest";

import { ROPE, ropeTarget } from "./rope";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("dusk keeps the lamp dim and the shape fearful", () => {
  const frame = ropeTarget(null, null);

  expect(frame.light).toBeLessThan(0.5);
  expect(frame.clarity).toBe(10);
});

test("raising the lamp transforms the silhouette from snake to coiled rope", () => {
  const dusk = ropeTarget({ clarity: 10, fear: true }, null);
  const bright = ropeTarget({ clarity: 70, fear: false }, 100);

  expect(bright.clarity).toBe(100);
  expect(bright.light).toBeGreaterThan(dusk.light);
  expect(ROPE.puppets(dusk).shapes).not.toEqual(ROPE.puppets(bright).shapes);
  expect(ROPE.readout(bright, format)).toBe("100%");
});

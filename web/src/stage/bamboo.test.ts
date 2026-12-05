import { expect, test } from "vitest";

import { BAMBOO, bambooTarget } from "./bamboo";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("high force splits the stiff post while yielding bamboo stays whole", () => {
  const calm = bambooTarget({ force: 10, wind: false }, null);
  const forced = bambooTarget({ force: 95, wind: true }, null);

  expect(calm.light).toBeGreaterThan(forced.light);
  expect(BAMBOO.puppets(calm).shapes).not.toEqual(BAMBOO.puppets(forced).shapes);
  expect(BAMBOO.readout(calm, format)).toBe("10%");
});

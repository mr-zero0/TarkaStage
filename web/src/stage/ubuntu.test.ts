import { expect, test } from "vitest";

import { UBUNTU, ubuntuTarget } from "./ubuntu";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 5,
};

test("sharing the flame brightens the whole stage without dimming the first light", () => {
  const one = ubuntuTarget({ shared: 1, circle: false }, null);
  const five = ubuntuTarget({ shared: 3, circle: true }, 5);

  expect(five.shared).toBe(5);
  expect(five.light).toBeGreaterThan(one.light);
  expect(UBUNTU.puppets(five).shapes.length).toBeGreaterThan(UBUNTU.puppets(one).shapes.length);
  expect(UBUNTU.readout(five, format)).toBe("5 / 5");
});

import { expect, test } from "vitest";

import { BRIDGE, bridgeTarget } from "./bridge";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 5,
};

test("kept promises light every bridge lantern while broken rules collapse the span", () => {
  const whole = bridgeTarget({ cheaters: 0, rule: true }, null);
  const broken = bridgeTarget({ cheaters: 3, rule: false }, 5);

  expect(broken.cheaters).toBe(5);
  expect(whole.light).toBeGreaterThan(broken.light);
  expect(BRIDGE.puppets(whole).shapes).not.toEqual(BRIDGE.puppets(broken).shapes);
  expect(BRIDGE.readout(broken, format)).toBe("5 / 5");
});

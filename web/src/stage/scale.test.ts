import { expect, test } from "vitest";

import { SCALE, scaleTarget } from "./scale";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("opening dims the scale before boldness is tested", () => {
  const frame = scaleTarget(null, null);

  expect(frame.light).toBeLessThan(0.6);
  expect(frame.boldness).toBe(50);
});

test("extremes tilt the beam in opposite directions while 50 levels it", () => {
  const low = scaleTarget({ boldness: 10, settled: true }, null);
  const mean = scaleTarget({ boldness: 50, settled: true }, null);
  const high = scaleTarget({ boldness: 90, settled: true }, null);

  expect(low.light).toBeLessThan(mean.light);
  expect(high.light).toBeLessThan(mean.light);
  expect(SCALE.puppets(low).shapes).not.toEqual(SCALE.puppets(mean).shapes);
  expect(SCALE.puppets(high).shapes).not.toEqual(SCALE.puppets(mean).shapes);
  expect(SCALE.readout(mean, format)).toBe("50 / 100");
});

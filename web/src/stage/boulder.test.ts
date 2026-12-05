import { expect, test } from "vitest";

import { BOULDER, boulderTarget } from "./boulder";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("climbing higher moves the stone up the ridge and brightens the beacon", () => {
  const base = boulderTarget({ climb: 10, carved: false }, null);
  const summit = boulderTarget({ climb: 70, carved: true }, 100);

  expect(summit.climb).toBe(100);
  expect(summit.light).toBeGreaterThan(base.light);
  expect(BOULDER.puppets(base).shapes).not.toEqual(BOULDER.puppets(summit).shapes);
  expect(BOULDER.readout(summit, format)).toBe("100%");
});

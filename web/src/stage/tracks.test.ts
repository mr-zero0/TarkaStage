import { expect, test } from "vitest";

import { TRACKS, tracksTarget } from "./tracks";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("switching the lever moves the handcar onto the side branch", () => {
  const main = tracksTarget({ switched: false, car_pos: 80 }, null);
  const side = tracksTarget({ switched: true, car_pos: 60 }, 80);

  expect(side.carPos).toBe(80);
  expect(TRACKS.puppets(main).shapes).not.toEqual(TRACKS.puppets(side).shapes);
  expect(TRACKS.readout(side, format)).toBe("80%");
});

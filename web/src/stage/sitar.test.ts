import { expect, test } from "vitest";

import { SITAR, sitarTarget } from "./sitar";

const format = {
  numbers: new Intl.NumberFormat("en"),
  percent: new Intl.NumberFormat("en", { style: "percent" }),
  max: 100,
};

test("opening keeps the sitar dimly lit before tuning", () => {
  const frame = sitarTarget(null, null);

  expect(frame.light).toBeLessThan(0.6);
  expect(frame.tension).toBe(50);
});

test("slack and overwound strings have less resonance light than the tuned middle", () => {
  const slack = sitarTarget({ tension: 10, tuned: true }, null);
  const tuned = sitarTarget({ tension: 50, tuned: true }, null);
  const tight = sitarTarget({ tension: 95, tuned: true }, null);

  expect(slack.light).toBeLessThan(tuned.light);
  expect(tight.light).toBeLessThan(tuned.light);
  expect(SITAR.puppets(slack).shapes).not.toEqual(SITAR.puppets(tuned).shapes);
  expect(SITAR.puppets(tight).shapes).not.toEqual(SITAR.puppets(tuned).shapes);
  expect(SITAR.readout(tuned, format)).toBe("50 / 100");
});

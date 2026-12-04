import { expect, test } from "vitest";

import { type Frame, Motion } from "./motion";

const START: Frame = { light: 0, enter: 0, newPlanks: 0, second: 0, zoom: 1, camX: 100, camY: 50 };
const END: Frame = { light: 1, enter: 1, newPlanks: 30, second: 1, zoom: 2, camX: 300, camY: 150 };

test("starts at the first frame and ends at the target", () => {
  const motion = new Motion(START);
  motion.retarget(END, 1000, 2000);

  expect(motion.at(1000)).toEqual(START);
  expect(motion.at(3000)).toEqual(END);
  expect(motion.at(9000)).toEqual(END);
});

test("halfway through the time it is halfway there, having eased in and out", () => {
  const motion = new Motion(START);
  motion.retarget(END, 0, 2000);

  expect(motion.at(1000).newPlanks).toBeCloseTo(15);
  expect(motion.at(500).newPlanks).toBeLessThan(7.5);
  expect(motion.at(1500).newPlanks).toBeGreaterThan(22.5);
});

test("retargeting in mid-flight continues from where it is, without a jump", () => {
  const motion = new Motion(START);
  motion.retarget(END, 0, 2000);
  const midway = motion.at(1000);

  motion.retarget(START, 1000, 2000);

  expect(motion.at(1000)).toEqual(midway);
  expect(motion.at(3000)).toEqual(START);
});

test("a zero duration jumps straight to the target", () => {
  const motion = new Motion(START);
  motion.retarget(END, 500, 0);

  expect(motion.at(500)).toEqual(END);
});

test("reports when it has settled", () => {
  const motion = new Motion(START);
  motion.retarget(END, 0, 2000);

  expect(motion.settled(1999)).toBe(false);
  expect(motion.settled(2000)).toBe(true);
});

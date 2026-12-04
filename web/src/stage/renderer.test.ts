import { expect, test } from "vitest";

import { pickContext, viewScale } from "./renderer";

const canvasWith = (supported: string[]) => ({
  getContext: (kind: string) => (supported.includes(kind) ? { kind } : null),
});

test("prefers the shader renderer when the browser has WebGL2", () => {
  expect(pickContext(canvasWith(["webgl2", "2d"])).kind).toBe("webgl");
});

test("falls back to flat drawing without WebGL2", () => {
  expect(pickContext(canvasWith(["2d"])).kind).toBe("flat");
});

test("draws nothing when the browser has no canvas support at all", () => {
  expect(pickContext(canvasWith([]))).toEqual({ kind: "none", context: null });
});

test("the ship fits a wide screen by height and a tall screen by width", () => {
  const wide = viewScale(1800, 700);
  const tall = viewScale(400, 700);

  expect(wide).toBeCloseTo(700 / 500);
  expect(tall).toBeCloseTo(400 / 820);
});

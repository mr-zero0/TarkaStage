import { expect, test } from "vitest";

import { sceneFor } from "./scenes";

test("every kind of scene the lessons use has a stage", () => {
  for (const kind of [
    "ship",
    "two-piles",
    "seed-tree",
    "cave",
    "balance-scale",
    "sitar-string",
    "rope-snake",
    "river-bamboo",
    "shared-flame",
    "town-bridge",
    "split-track",
    "mountain-boulder",
  ]) {
    expect(sceneFor(kind)).toBeDefined();
  }
});

test("a kind that is not built has no stage, even one named like a built-in property", () => {
  expect(sceneFor("not-built")).toBeUndefined();
  expect(sceneFor(undefined)).toBeUndefined();
  expect(sceneFor("toString")).toBeUndefined();
});

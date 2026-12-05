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
    "lantern-layers",
    "courtyard-chimes",
    "river-petals",
    "ocean-waves",
    "mirror-doubt",
    "jazz-stage",
    "cosmos-lens",
    "first-spark",
    "dawn-summit",
    "civic-charter",
    "billiard-habit",
    "daylight-lantern",
    "quiet-garden",
    "horizon-poise",
  ]) {
    const scene = sceneFor(kind);
    expect(scene).toBeDefined();
    if (scene) {
      const idle = scene.target(null, null);
      expect(Array.isArray(scene.puppets(idle).shapes), kind).toBe(true);
      const active = scene.target({}, null);
      expect(scene.puppets(active).shapes.length, kind).toBeGreaterThan(0);
    }
  }
});

test("a kind that is not built has no stage, even one named like a built-in property", () => {
  expect(sceneFor("not-built")).toBeUndefined();
  expect(sceneFor(undefined)).toBeUndefined();
  expect(sceneFor("toString")).toBeUndefined();
});

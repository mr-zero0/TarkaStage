import { expect, test } from "vitest";

import { keysToCamel } from "./caseConvert";

test("turns snake_case keys into camelCase at every depth", () => {
  const answer = { one_line_hook: "x", core_steps: [{ scene_id: 1 }], allows: { audio: true } };

  expect(keysToCamel(answer)).toEqual({
    oneLineHook: "x",
    coreSteps: [{ sceneId: 1 }],
    allows: { audio: true },
  });
});

test("leaves values alone, including ones that contain underscores", () => {
  expect(keysToCamel({ mode: "no_audio", requested_language: "hi", count: null })).toEqual({
    mode: "no_audio",
    requestedLanguage: "hi",
    count: null,
  });
});

test("leaves a visual's params untouched, because a slider refers to them by name", () => {
  const scene = {
    visual: { kind: "ship", params: { new_planks: 3 } },
    parameter: { name: "new_planks" },
  };

  expect(keysToCamel(scene)).toEqual(scene);
});

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { Challenge, Lesson, Scene } from "../api/modules";
import type { AnyScene } from "../stage/scenes";
import { challengePicture } from "./Challenge";
import { Theatre } from "./Theatre";

const LAST_SCENE = { kind: "seed-tree", params: { growth: 1, fruit: true } };
const POOR_CROP = { kind: "seed-tree", params: { growth: 1, fruit: "few" } };
const FARMER_LEAVES = { kind: "seed-tree", params: { growth: 1, fruit: "few", farmer: "leaves" } };

const SCENES: Scene[] = [
  { id: "the-gita", text: "A poem about a hard choice.", visual: { kind: "seed-tree", params: {} } },
  { id: "the-lesson", text: "The work is yours to do.", visual: LAST_SCENE },
];

const question = (visual?: typeof POOR_CROP): Challenge => ({
  kind: "decision",
  prompt: "What fits the Gita's lesson?",
  visual,
  options: [
    { id: "stop-farming", label: "Stop farming", feedback: "Not the answer.", visual: FARMER_LEAVES },
    { id: "tend-again", label: "Tend the tree again", feedback: "That is the lesson." },
  ],
});

test("a picked answer shows its own picture", () => {
  expect(challengePicture(SCENES, question(POOR_CROP), "stop-farming")).toBe(FARMER_LEAVES);
});

test("an answer without a picture keeps the question's picture", () => {
  expect(challengePicture(SCENES, question(POOR_CROP), "tend-again")).toBe(POOR_CROP);
});

test("before any answer the stage shows the question's own picture", () => {
  expect(challengePicture(SCENES, question(POOR_CROP), null)).toBe(POOR_CROP);
});

test("a question without a picture keeps the last scene's", () => {
  expect(challengePicture(SCENES, question(), null)).toBe(LAST_SCENE);
  expect(challengePicture(SCENES, question(), "tend-again")).toBe(LAST_SCENE);
});

/** Stands in for a kind of scene and records which settings the stage was asked to show. */
function recordingKind(shown: unknown[]): AnyScene {
  return {
    look: { ground: "none", sway: 0, pivot: [0, 0], dye: [1, 0, 0] },
    target: (params) => {
      shown.push(params);
      return { light: 1, zoom: 1, camX: 0, camY: 0 };
    },
    puppets: () => ({ shapes: [] }),
    transitionMs: () => 0,
    readout: () => "",
  };
}

test("the stage is given the question's picture, and each picked answer's as it is picked", () => {
  const shown: unknown[] = [];
  const latest = (): unknown => shown[shown.length - 1];
  const lesson: Lesson = {
    slug: "karma-and-duty",
    title: "Karma and Duty",
    oneLineHook: "Do your work with care.",
    everydayAnalogy: "A farmer cannot order the rain.",
    language: "en",
    requestedLanguage: "en",
    coreSteps: SCENES,
    interactiveChallenge: question(POOR_CROP),
  };

  render(
    <Theatre
      lesson={lesson}
      scenes={SCENES}
      kind={recordingKind(shown)}
      address={{ module: "karma-and-duty", scene: null, challenge: true, mode: "no_audio", lang: "en" }}
      listAddress="/"
    />,
  );
  expect(latest()).toBe(POOR_CROP.params);

  fireEvent.click(screen.getByRole("button", { name: "Stop farming" }));
  expect(latest()).toBe(FARMER_LEAVES.params);

  // Taking the answer back shows the question's picture again.
  fireEvent.click(screen.getByRole("button", { name: "Stop farming" }));
  expect(latest()).toBe(POOR_CROP.params);
});

test("displays step progress rail and shared-layout highlight on the picked answer", () => {
  const { container } = render(
    <Theatre
      lesson={{
        slug: "karma-and-duty",
        title: "Karma and Duty",
        oneLineHook: "Do your work with care.",
        everydayAnalogy: "A farmer cannot order the rain.",
        language: "en",
        requestedLanguage: "en",
        coreSteps: SCENES,
        interactiveChallenge: question(POOR_CROP),
      }}
      scenes={SCENES}
      kind={recordingKind([])}
      address={{ module: "karma-and-duty", scene: null, challenge: true, mode: "no_audio", lang: "en" }}
      listAddress="/"
    />,
  );

  expect(container.querySelector(".band-rail-fill")).not.toBeNull();
  expect(container.querySelector(".answer-glow")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Stop farming" }));
  expect(container.querySelector(".answer-glow")).not.toBeNull();
});

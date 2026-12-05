import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { FORBIDDEN_IN_NO_AUDIO } from "../test-guard";
import { Lesson } from "./Lesson";

const SHIP = {
  slug: "the-ship",
  title: "The Ship of Theseus",
  one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
  everyday_analogy: "You replace your phone's screen, then its battery, then its back cover.",
  language: "en",
  requested_language: "en",
  core_steps: [
    {
      id: "old-ship",
      text: "A hero sailed home in a wooden ship.",
      visual: { kind: "ship", params: { new_planks: 0 } },
    },
    {
      id: "one-plank",
      text: "One plank rots. Workers swap it.",
      visual: { kind: "ship", params: { new_planks: 1 } },
    },
    {
      id: "all-planks",
      text: "One day, no old wood is left.",
      visual: { kind: "ship", params: { new_planks: 30 } },
      parameter: { name: "new_planks", min: 0, max: 30, step: 1, default: 30 },
    },
  ],
};

const UNBUILT = {
  ...SHIP,
  title: "Stoic Control",
  core_steps: [{ id: "the-test", text: "Is this up to me?", visual: { kind: "not-built", params: {} } }],
};

const PILES = {
  ...SHIP,
  title: "Stoic Control",
  core_steps: [
    {
      id: "the-test",
      text: "Is this up to me?",
      visual: { kind: "two-piles", params: { sorted: 0 } },
    },
    {
      id: "where-effort-goes",
      text: "Spend your effort on what is up to you.",
      visual: { kind: "two-piles", params: { sorted: 6, effort_on_mine: 50 } },
      parameter: { name: "effort_on_mine", min: 0, max: 100, step: 10, default: 50 },
    },
  ],
};

const ADDRESS = { module: "the-ship", scene: null, mode: "no_audio", lang: "en" } as const;

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function serve(body: unknown, status = 200) {
  const fetchMock = vi.fn(async (_url: string) => answer(body, status));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function openShip(address: typeof ADDRESS | (Omit<typeof ADDRESS, "scene"> & { scene: string }) = ADDRESS) {
  serve(SHIP);
  window.history.replaceState(null, "", "/?module=the-ship&mode=no_audio");
  render(<Lesson address={address} />);
  await screen.findByRole("button", { name: /Begin|Back/ });
}

test("asks for the lesson with its mode and language while showing a loading state", async () => {
  const fetchMock = serve(SHIP);

  render(<Lesson address={ADDRESS} />);

  expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Loading lesson");
  await screen.findByRole("button", { name: "Begin" });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/module?slug=the-ship&mode=no_audio&lang=en");
});

test("a ship lesson opens on its title, hook and analogy, with a way to begin", async () => {
  await openShip();

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The Ship of Theseus");
  expect(screen.getByText(SHIP.one_line_hook).tagName).toBe("P");
  expect(screen.getByText(SHIP.everyday_analogy).tagName).toBe("P");
  expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
});

test("Begin shows the first scene's card and records the scene in the address", async () => {
  await openShip();

  fireEvent.click(screen.getByRole("button", { name: "Begin" }));

  expect(screen.getByText("A hero sailed home in a wooden ship.")).toBeDefined();
  expect(window.location.search).toBe("?module=the-ship&scene=old-ship&mode=no_audio");
  expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
});

test("Next and Back move through the scenes, and the last scene has no Next", async () => {
  await openShip();
  fireEvent.click(screen.getByRole("button", { name: "Begin" }));

  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("One plank rots. Workers swap it.")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("One day, no old wood is left.")).toBeDefined();
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByText("One plank rots. Workers swap it.")).toBeDefined();
});

test("the arrow keys move through the scenes too", async () => {
  await openShip();
  fireEvent.click(screen.getByRole("button", { name: "Begin" }));

  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(screen.getByText("One plank rots. Workers swap it.")).toBeDefined();

  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(screen.getByText("A hero sailed home in a wooden ship.")).toBeDefined();
});

test("an address that names a scene opens on that scene", async () => {
  await openShip({ ...ADDRESS, scene: "all-planks" });

  expect(screen.getByText("One day, no old wood is left.")).toBeDefined();
});

test("a scene with a parameter gets a slider named by its card, and a count that follows it", async () => {
  await openShip({ ...ADDRESS, scene: "all-planks" });

  const slider = screen.getByRole("slider");
  const labelledBy = slider.getAttribute("aria-labelledby") ?? "";
  expect(document.getElementById(labelledBy)?.textContent).toContain(
    "One day, no old wood is left.",
  );
  expect(screen.getByRole("status").textContent).toBe("30 / 30");

  fireEvent.change(slider, { target: { value: "12" } });

  expect(screen.getByRole("status").textContent).toBe("12 / 30");
});

test("arrow keys pressed on the slider do not change the scene", async () => {
  await openShip({ ...ADDRESS, scene: "all-planks" });

  fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });

  expect(screen.getByText("One day, no old wood is left.")).toBeDefined();
});

test("scenes without a parameter show no slider", async () => {
  await openShip({ ...ADDRESS, scene: "old-ship" });

  expect(screen.queryByRole("slider")).toBeNull();
});

const QUESTION = "Which one is the ship of Theseus?";
const ASKING = {
  ...SHIP,
  interactive_challenge: {
    kind: "decision",
    prompt: QUESTION,
    options: [
      {
        id: "repaired-ship",
        label: "The repaired ship",
        feedback: "You follow the ship's story.",
        visual: { kind: "ship", params: { new_planks: 30, look_at: "repaired" } },
      },
      {
        id: "old-planks-ship",
        label: "The ship built from old planks",
        feedback: "You follow the material.",
      },
    ],
  },
};

const card = (): HTMLElement => document.querySelector("[data-role=card]") as HTMLElement;
const choice = (label: string): HTMLElement => screen.getByRole("button", { name: label });

async function openQuestion() {
  serve(ASKING);
  window.history.replaceState(null, "", "/?module=the-ship&mode=no_audio");
  render(<Lesson address={{ ...ADDRESS, scene: "all-planks" }} />);
  fireEvent.click(await screen.findByRole("button", { name: "Next" }));
}

test("after the last scene, Next opens the closing question with its answers as buttons", async () => {
  await openQuestion();

  expect(card().textContent).toContain(QUESTION);
  expect(screen.getByRole("group", { name: QUESTION })).toBeDefined();
  expect(
    screen.getAllByRole("button", { pressed: false }).map((button) => button.textContent),
  ).toEqual(["The repaired ship", "The ship built from old planks"]);
  expect(window.location.search).toBe("?module=the-ship&step=challenge&mode=no_audio");
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  expect(screen.queryByRole("slider")).toBeNull();
});

test("picking an answer puts its feedback on the card, marks it, and tells screen readers", async () => {
  await openQuestion();

  fireEvent.click(choice("The repaired ship"));

  expect(card().textContent).toContain("You follow the ship's story.");
  expect(card().textContent).not.toContain(QUESTION);
  expect(card().getAttribute("aria-live")).toBe("polite");
  expect(choice("The repaired ship").getAttribute("aria-pressed")).toBe("true");
  expect(choice("The ship built from old planks").getAttribute("aria-pressed")).toBe("false");
});

test("the reader can try another answer, or take an answer back to see the question again", async () => {
  await openQuestion();
  fireEvent.click(choice("The repaired ship"));

  fireEvent.click(choice("The ship built from old planks"));
  expect(card().textContent).toContain("You follow the material.");
  expect(choice("The repaired ship").getAttribute("aria-pressed")).toBe("false");

  fireEvent.click(choice("The ship built from old planks"));
  expect(card().textContent).toContain(QUESTION);
  expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
});

test("an address at the closing question opens on it, and the arrow keys lead back", async () => {
  serve(ASKING);
  render(<Lesson address={{ ...ADDRESS, challenge: true }} />);
  await screen.findByRole("group", { name: QUESTION });

  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(screen.getByText("One day, no old wood is left.")).toBeDefined();

  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(card().textContent).toContain(QUESTION);
});

test("a key pressed the instant the question appears is not lost", async () => {
  serve(ASKING);
  // Presses the key from inside the change that draws the question, before anything else runs.
  const pressed = new Promise<void>((resolve) => {
    const watcher = new MutationObserver(() => {
      if (document.querySelector(".answers")) {
        watcher.disconnect();
        fireEvent.keyDown(window, { key: "ArrowLeft" });
        resolve();
      }
    });
    watcher.observe(document.body, { childList: true, subtree: true });
  });

  render(<Lesson address={{ ...ADDRESS, challenge: true }} />);
  await pressed;

  expect(await screen.findByText("One day, no old wood is left.")).toBeDefined();
});

test("going back from the question and returning asks afresh", async () => {
  await openQuestion();
  fireEvent.click(choice("The repaired ship"));

  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByText("One day, no old wood is left.")).toBeDefined();
  expect(screen.queryByRole("group", { name: QUESTION })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(card().textContent).toContain(QUESTION);
  expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
});

test("when Next disappears at the question, the keyboard focus moves to the card", async () => {
  serve(ASKING);
  render(<Lesson address={{ ...ADDRESS, scene: "all-planks" }} />);
  const next = await screen.findByRole("button", { name: "Next" });
  next.focus();

  fireEvent.click(next);

  expect(document.activeElement).toBe(card());
});

test("while Next is still there, the focus stays on it and the new card is read out instead", async () => {
  await openShip();
  fireEvent.click(screen.getByRole("button", { name: "Begin" }));
  const next = screen.getByRole("button", { name: "Next" });
  next.focus();

  fireEvent.click(next);

  expect(document.activeElement).toBe(next);
  expect(card().textContent).toContain("One plank rots. Workers swap it.");
  expect(card().getAttribute("aria-live")).toBe("polite");
});

test("a lesson whose closing question has no answers to pick ends at its last scene", async () => {
  serve({
    ...SHIP,
    interactive_challenge: {
      kind: "slider",
      prompt: "How many planks can change before it is a new ship?",
      slider: { name: "new_planks", min: 0, max: 30, step: 1, default: 15 },
    },
  });

  render(<Lesson address={{ ...ADDRESS, scene: "all-planks", challenge: true }} />);

  await screen.findByRole("button", { name: "Back" });
  expect(screen.getByText("One day, no old wood is left.")).toBeDefined();
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
});

test("a mode that allows no pictures gets the listening view: the title and the part, without a stage", async () => {
  serve({ ...SHIP, mode: "audio_only", allows: { visuals: false, audio: true, captions: true } });

  render(<Lesson address={{ ...ADDRESS, mode: "audio_only" }} />);

  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("The Ship of Theseus");
  expect(screen.getByText("Part 1 of 3")).toBeDefined();
  expect(document.querySelector("canvas.stage")).toBeNull();
  expect(screen.queryByRole("button", { name: "Begin" })).toBeNull();
});

test("a part's sound address from the server reaches the player", async () => {
  serve({
    ...SHIP,
    mode: "audio_only",
    allows: { visuals: false, audio: true, captions: true },
    core_steps: SHIP.core_steps.map((scene) => ({
      ...scene,
      audio: `/api/audio?slug=the-ship&scene=${scene.id}&lang=en`,
    })),
  });

  render(<Lesson address={{ ...ADDRESS, mode: "audio_only" }} />);
  await screen.findByRole("button", { name: "Play" });

  expect(document.querySelector("audio")?.getAttribute("src")).toBe(
    "/api/audio?slug=the-ship&scene=old-ship&lang=en",
  );
});

test("in no-audio mode the lesson page holds no sound, caption or speaker element", async () => {
  // A guard for any step that adds sound: none of these may ever be rendered in this mode.
  const forbidden = FORBIDDEN_IN_NO_AUDIO;
  serve({ ...ASKING, mode: "no_audio", allows: { visuals: true, audio: false, captions: false } });

  render(<Lesson address={{ ...ADDRESS, scene: "all-planks" }} />);
  const next = await screen.findByRole("button", { name: "Next" });
  expect(document.querySelector(forbidden)).toBeNull();

  fireEvent.click(next);
  fireEvent.click(choice("The repaired ship"));
  expect(document.querySelector(forbidden)).toBeNull();
});

test("when English is served for another language, the lesson says so in one line", async () => {
  serve({ ...SHIP, requested_language: "ta", language: "en" });

  render(<Lesson address={{ ...ADDRESS, lang: "ta" }} />);
  await screen.findByRole("button", { name: "Begin" });

  expect(screen.getByRole("note").textContent).toBe(
    "This lesson is not in Tamil yet. It is shown in English.",
  );
});

test("a lesson served in the language that was asked for carries no such line", async () => {
  await openShip();

  expect(screen.queryByRole("note")).toBeNull();
});

test("lesson text is marked with the language it is written in, and the buttons stay English", async () => {
  serve({ ...SHIP, requested_language: "hi", language: "hi", title: "थीसियस का जहाज़" });
  render(<Lesson address={{ ...ADDRESS, lang: "hi" }} />);

  const title = await screen.findByRole("heading", { level: 1 });
  expect(title.closest("[lang]")?.getAttribute("lang")).toBe("hi");

  const begin = screen.getByRole("button", { name: "Begin" });
  expect(begin.closest("[lang]")?.getAttribute("lang")).toBe("en");

  fireEvent.click(begin);
  expect(card().closest("[lang]")?.getAttribute("lang")).toBe("hi");
});

test("a two-piles lesson gets the stage, and its effort slider reads as a percentage", async () => {
  serve(PILES);

  render(<Lesson address={{ ...ADDRESS, scene: "where-effort-goes" }} />);

  const slider = await screen.findByRole("slider");
  expect(screen.getByRole("status").textContent).toBe("50%");

  fireEvent.change(slider, { target: { value: "80" } });

  expect(screen.getByRole("status").textContent).toBe("80%");
});

test("a lesson whose visual is not built yet keeps the plain header", async () => {
  serve(UNBUILT);

  render(<Lesson address={ADDRESS} />);

  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("Stoic Control");
  expect(screen.queryByRole("button", { name: "Begin" })).toBeNull();
  expect(screen.getByRole("link", { name: "All lessons" }).getAttribute("href")).toBe(
    "/?mode=no_audio",
  );
});

test("the theatre links back to the lesson list, keeping the mode", async () => {
  await openShip();

  expect(screen.getByRole("link", { name: "All lessons" }).getAttribute("href")).toBe(
    "/?mode=no_audio",
  );
});

test("the theatre's All lessons link moves to the list without loading the page again", async () => {
  await openShip();

  const leftToBrowser = fireEvent.click(screen.getByRole("link", { name: "All lessons" }));

  expect(leftToBrowser).toBe(false);
  expect(window.location.search).toBe("?mode=no_audio");
});

test("a lesson that does not exist says so and points to the list", async () => {
  serve({ detail: "no module with slug 'x'" }, 404);

  render(<Lesson address={ADDRESS} />);

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("This lesson does not exist.");
  expect(alert.textContent).not.toContain("no module");
  expect(screen.getByRole("link", { name: "See all lessons" }).getAttribute("href")).toBe(
    "/?mode=no_audio",
  );
});

test("a failed load can be tried again", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(answer({ detail: "server text" }, 500))
    .mockResolvedValueOnce(answer(SHIP));
  vi.stubGlobal("fetch", fetchMock);

  render(<Lesson address={ADDRESS} />);

  expect((await screen.findByRole("alert")).textContent).toContain("The lesson did not load.");

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  await screen.findByRole("button", { name: "Begin" });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("swiping horizontally across the stage moves between steps on touch devices", async () => {
  serve(SHIP);
  window.history.replaceState(null, "", "/?module=the-ship");
  const { container } = render(<Lesson address={ADDRESS} />);

  await screen.findByRole("button", { name: "Begin" });
  const cloth = container.querySelector(".cloth") as HTMLElement;

  fireEvent.pointerDown(cloth, { clientX: 280, clientY: 160, pointerId: 1 });
  fireEvent.pointerUp(cloth, { clientX: 160, clientY: 166, pointerId: 1 });
  expect(screen.getByText(SHIP.core_steps[0].text)).toBeDefined();

  fireEvent.pointerDown(cloth, { clientX: 160, clientY: 160, pointerId: 1 });
  fireEvent.pointerUp(cloth, { clientX: 280, clientY: 164, pointerId: 1 });
  expect(screen.getByRole("button", { name: "Begin" })).toBeDefined();
});

test("Go Deeper keeps sources hidden until toggled and respects the No audio guard", async () => {
  serve({
    ...SHIP,
    deeper_notes: "Numerical versus qualitative identity.",
    timeline: [{ period: "c. 100 CE", event: "Plutarch records the ship debate." }],
    sources: [{ work: "Life of Theseus", author: "Plutarch" }],
  });
  window.history.replaceState(null, "", "/?module=the-ship&mode=no_audio");
  render(<Lesson address={ADDRESS} />);

  const toggle = await screen.findByRole("button", { name: /Go Deeper/ });
  expect(screen.queryByText(/Plutarch records/)).toBeNull();

  fireEvent.click(toggle);

  expect(screen.getByText(/Numerical versus qualitative identity/)).toBeDefined();
  expect(screen.getByText(/Life of Theseus/)).toBeDefined();
  expect(document.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

test("Interactive mode offers Sound off/on when allowed and stops/unloads sound in No audio", async () => {
  serve({
    ...SHIP,
    allows: { visuals: true, audio: true, captions: true },
    core_steps: SHIP.core_steps.map((scene) => ({
      ...scene,
      audio: `/api/audio?slug=the-ship&scene=${scene.id}&lang=en`,
    })),
  });
  const interactiveAddr = { ...ADDRESS, mode: "interactive" } as const;
  window.history.replaceState(null, "", "/?module=the-ship&mode=interactive");
  const { rerender } = render(<Lesson address={interactiveAddr} />);

  const soundButton = await screen.findByRole("button", { name: "Sound off" });
  expect(document.querySelector("audio")).toBeNull();

  fireEvent.click(soundButton);
  expect(screen.getByRole("button", { name: "Sound on" }).getAttribute("aria-pressed")).toBe("true");
  expect(document.querySelector("audio")).not.toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Begin" }));
  const activeAudio = document.querySelector("audio") as HTMLAudioElement;
  expect(activeAudio.getAttribute("src")).toBe("/api/audio?slug=the-ship&scene=old-ship&lang=en");

  // Switching to No audio clears the audio toggle and unloads active sound immediately.
  rerender(<Lesson address={{ ...ADDRESS, scene: "old-ship" }} />);
  await screen.findByText("A hero sailed home in a wooden ship.");
  expect(screen.queryByRole("button", { name: /Sound/ })).toBeNull();
  expect(document.querySelector("audio")).toBeNull();
  expect(document.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

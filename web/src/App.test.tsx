import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { App } from "./App";
import { FORBIDDEN_IN_NO_AUDIO } from "./test-guard";
import { takeArrival } from "./useAddress";

const LIST = [
  {
    id: "ship-of-theseus",
    slug: "the-ship",
    category: "thought",
    tradition: "Greek",
    title: "The Ship of Theseus",
    one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
    language: "en",
  },
];

const LESSON = {
  slug: "the-ship",
  title: "The Ship of Theseus",
  one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
  everyday_analogy: "You replace your phone's screen, then its battery, then its back cover.",
  language: "en",
  requested_language: "en",
};

function serve() {
  const fetchMock = vi.fn(async (url: string) =>
    new Response(JSON.stringify(url.startsWith("/api/modules") ? LIST : LESSON)),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const requests = (fetchMock: ReturnType<typeof serve>): string[] =>
  fetchMock.mock.calls.map(([url]) => url);

test("the bare address shows the lesson list", async () => {
  serve();
  window.history.replaceState(null, "", "/");

  render(<App />);

  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.textContent).toBe("TarkaStage");
  const mark = heading.querySelector("svg");
  expect(mark).not.toBeNull();
  expect(mark?.getAttribute("aria-hidden")).toBe("true");
  await screen.findByRole("link", { name: /The Ship of Theseus/ });
});

test("an address that names a lesson shows that lesson", async () => {
  const fetchMock = serve();
  window.history.replaceState(null, "", "/?module=the-ship&mode=no_audio");

  render(<App />);

  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("The Ship of Theseus");
  expect(requests(fetchMock)).toContain("/api/module?slug=the-ship&mode=no_audio&lang=en");
});

test("the mode pill is on the lesson list and on a lesson", async () => {
  serve();
  window.history.replaceState(null, "", "/");
  render(<App />);
  expect(screen.getByRole("combobox", { name: "Mode" })).toBeDefined();

  fireEvent.click(await screen.findByRole("link", { name: /The Ship of Theseus/ }));
  await screen.findByText(LESSON.everyday_analogy);

  expect(screen.getByRole("combobox", { name: "Mode" })).toBeDefined();
});

test("switching the mode asks the server for the lesson again, in the new mode", async () => {
  const fetchMock = serve();
  window.history.replaceState(null, "", "/?module=the-ship");
  render(<App />);
  await screen.findByText(LESSON.everyday_analogy);

  fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: "no_audio" } });

  expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Loading lesson");
  await screen.findByText(LESSON.everyday_analogy);
  expect(requests(fetchMock).at(-1)).toBe("/api/module?slug=the-ship&mode=no_audio&lang=en");
  expect(window.location.search).toBe("?module=the-ship&mode=no_audio");
});

test("choosing a lesson opens it without loading the page again", async () => {
  serve();
  window.history.replaceState(null, "", "/");
  render(<App />);

  const leftToBrowser = fireEvent.click(
    await screen.findByRole("link", { name: /The Ship of Theseus/ }),
  );

  expect(leftToBrowser).toBe(false);
  await screen.findByText(LESSON.everyday_analogy);
  expect(window.location.search).toBe("?module=the-ship");
});

test("All lessons returns to the list without loading the page again", async () => {
  serve();
  window.history.replaceState(null, "", "/?module=the-ship");
  render(<App />);

  const leftToBrowser = fireEvent.click(await screen.findByRole("link", { name: "All lessons" }));

  expect(leftToBrowser).toBe(false);
  await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(window.location.search).toBe("");
});

test("after choosing a lesson, the keyboard focus moves to the lesson, which is named by its title", async () => {
  serve();
  window.history.replaceState(null, "", "/");
  render(<App />);
  const link = await screen.findByRole("link", { name: /The Ship of Theseus/ });
  link.focus();

  fireEvent.click(link);
  await screen.findByText(LESSON.everyday_analogy);

  expect(document.activeElement).toBe(screen.getByRole("main", { name: "The Ship of Theseus" }));
});

test("the old mode's lesson is off the page before the new mode's is asked for", async () => {
  // What a mode allows comes with the lesson, so nothing fetched for the old mode may linger.
  let oldLessonStillShown: boolean | undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("mode=no_audio")) {
        oldLessonStillShown = screen.queryByText(LESSON.everyday_analogy) !== null;
      }
      return new Response(JSON.stringify(url.startsWith("/api/modules") ? LIST : LESSON));
    }),
  );
  window.history.replaceState(null, "", "/?module=the-ship");
  render(<App />);
  await screen.findByText(LESSON.everyday_analogy);

  fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: "no_audio" } });
  await screen.findByText(LESSON.everyday_analogy);

  expect(oldLessonStillShown).toBe(false);
});

/** One lesson as the server sends it for Audio only (with sound) and for No audio (without). */
function serveWithSound() {
  const scenes = ["old-ship", "one-plank"].map((id, planks) => ({
    id,
    text: `Scene ${planks + 1}.`,
    visual: { kind: "ship", params: { new_planks: planks } },
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.startsWith("/api/modules")) {
        return new Response(JSON.stringify(LIST));
      }
      const listening = url.includes("mode=audio_only");
      return new Response(
        JSON.stringify({
          ...LESSON,
          allows: { visuals: !listening, audio: listening, captions: listening },
          core_steps: listening
            ? scenes.map((scene) => ({
                ...scene,
                audio: `/api/audio?slug=the-ship&scene=${scene.id}&lang=en`,
              }))
            : scenes,
        }),
      );
    }),
  );
}

test("switching from Audio only to No audio stops the sound at once and unloads it", async () => {
  serveWithSound();
  window.history.replaceState(null, "", "/?module=the-ship&mode=audio_only");
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Play" }));
  const sound = document.querySelector("audio") as HTMLAudioElement;
  expect(sound.paused).toBe(false);

  fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: "no_audio" } });

  // FR-2.1: before the new mode's lesson has even arrived.
  expect(sound.paused).toBe(true);
  expect(sound.getAttribute("src")).toBeNull();
});

test("switching from Audio only with the words on to No audio leaves no sound or caption element", async () => {
  const forbidden = FORBIDDEN_IN_NO_AUDIO;
  serveWithSound();
  window.history.replaceState(null, "", "/?module=the-ship&mode=audio_only");
  render(<App />);
  fireEvent.click(await screen.findByRole("checkbox", { name: "Show the words" }));
  expect(document.querySelector("[class*='caption' i]")).not.toBeNull();

  fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: "no_audio" } });
  expect(document.querySelector(forbidden)).toBeNull();

  await screen.findByRole("button", { name: "Begin" });
  expect(document.querySelector(forbidden)).toBeNull();
});

test("a lesson with a stage takes the keyboard focus too when it is reached without a reload", async () => {
  const staged = {
    ...LESSON,
    core_steps: ["old-ship", "one-plank", "all-planks"].map((id, planks) => ({
      id,
      text: `Scene ${planks + 1}.`,
      visual: { kind: "ship", params: { new_planks: planks } },
    })),
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      new Response(JSON.stringify(url.startsWith("/api/modules") ? LIST : staged)),
    ),
  );
  window.history.replaceState(null, "", "/");
  render(<App />);
  const link = await screen.findByRole("link", { name: /The Ship of Theseus/ });
  link.focus();

  fireEvent.click(link);
  await screen.findByRole("button", { name: "Begin" });

  expect(document.activeElement).toBe(screen.getByRole("main", { name: "The Ship of Theseus" }));
});

test("after All lessons, the keyboard focus moves to the lesson list", async () => {
  serve();
  window.history.replaceState(null, "", "/?module=the-ship");
  render(<App />);
  const link = await screen.findByRole("link", { name: "All lessons" });
  link.focus();

  fireEvent.click(link);

  expect(document.activeElement).toBe(screen.getByRole("main", { name: "Lessons" }));
});

test("switching the mode leaves the keyboard focus on the pill", async () => {
  serve();
  window.history.replaceState(null, "", "/?module=the-ship");
  render(<App />);
  await screen.findByText(LESSON.everyday_analogy);
  const pill = screen.getByRole("combobox", { name: "Mode" });
  pill.focus();

  fireEvent.change(pill, { target: { value: "no_audio" } });
  await screen.findByText(LESSON.everyday_analogy);

  expect(document.activeElement).toBe(pill);
});

test("a lesson opened by a fresh load takes no focus", async () => {
  serve();
  takeArrival();
  window.history.replaceState(null, "", "/?module=the-ship");

  render(<App />);
  await screen.findByText(LESSON.everyday_analogy);

  expect(document.activeElement).toBe(document.body);
});

test("the browser's Back and Forward buttons show the page their address names", async () => {
  serve();
  window.history.replaceState(null, "", "/");
  render(<App />);
  await screen.findByRole("link", { name: /The Ship of Theseus/ });

  // What the browser does on Back or Forward: the address changes, then popstate fires.
  window.history.replaceState(null, "", "/?module=the-ship");
  fireEvent.popState(window);

  await screen.findByText(LESSON.everyday_analogy);
});

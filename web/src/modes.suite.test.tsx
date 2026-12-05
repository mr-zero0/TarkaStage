/**
 * The cross-mode suite, page half. It drives the whole app through a lesson in each mode and
 * across every switch between modes, on answers shaped as the server sends them.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { App } from "./App";
import { FORBIDDEN_IN_NO_AUDIO } from "./test-guard";

type Mode = "interactive" | "audio_only" | "no_audio";

/** PRD 2.2, copied by hand from docs/SPEC.md and not from the code under test. */
const ALLOWS: Record<Mode, { visuals: boolean; audio: boolean; captions: boolean }> = {
  interactive: { visuals: true, audio: true, captions: true },
  audio_only: { visuals: false, audio: true, captions: true },
  no_audio: { visuals: true, audio: false, captions: false },
};

/** What the same table gives each mode to show: the stage, or the player. */
const SHOWS: Record<Mode, { stages: number; player: boolean }> = {
  interactive: { stages: 1, player: false },
  audio_only: { stages: 0, player: true },
  no_audio: { stages: 1, player: false },
};

// The lesson list and one lesson, copied from the real server's answers for the shipped content.
const LIST = [
  {
    id: "karma-and-duty",
    slug: "karma-and-duty",
    category: "thought",
    tradition: "Indian",
    title: "Karma and Duty",
    one_line_hook: "Do your work with care. Hold the result lightly.",
    language: "en",
  },
  {
    id: "ship-of-theseus",
    slug: "ship-of-theseus",
    category: "thought",
    tradition: "Greek",
    title: "The Ship of Theseus",
    one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
    language: "en",
  },
  {
    id: "stoic-control",
    slug: "stoic-control",
    category: "school",
    tradition: "Greek",
    title: "Stoic Control",
    one_line_hook: "Put your effort where you have a say. Let go of the rest.",
    language: "en",
  },
];

const SHIP = {
  id: "ship-of-theseus",
  slug: "ship-of-theseus",
  category: "thought",
  tradition: "Greek",
  title: "The Ship of Theseus",
  one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
  everyday_analogy:
    "You replace your phone's screen, then its battery, then its back cover. Is it still the phone you bought?",
  core_steps: [
    {
      id: "old-ship",
      text: "Long ago, a hero named Theseus sailed home in a wooden ship. His city kept the ship for a very long time.",
      visual: { kind: "ship", params: { new_planks: 0 } },
    },
    {
      id: "one-plank",
      text: "After some years, one plank rots. Workers swap it for a new one.",
      visual: { kind: "ship", params: { new_planks: 1 } },
    },
    {
      id: "all-planks",
      text: "Year after year, they swap more planks. One day, no old wood is left.",
      visual: { kind: "ship", params: { new_planks: 30 } },
      parameter: { name: "new_planks", min: 0, max: 30, step: 1, default: 30 },
    },
    {
      id: "second-ship",
      text: "Now suppose someone saved every old plank and built a ship from them. There are two ships.",
      visual: { kind: "ship", params: { new_planks: 30, second_ship: true } },
    },
  ],
  interactive_challenge: {
    kind: "decision",
    prompt: "Which one is the ship of Theseus?",
    options: [
      {
        id: "repaired-ship",
        label: "The repaired ship",
        feedback:
          "You follow the ship's story. It was repaired bit by bit and never stopped being a ship, so for you it stayed the same one.",
        visual: {
          kind: "ship",
          params: { new_planks: 30, second_ship: true, look_at: "repaired" },
        },
      },
      {
        id: "old-planks-ship",
        label: "The ship built from old planks",
        feedback: "You follow the material. For you, the first wood is the first ship.",
        visual: {
          kind: "ship",
          params: { new_planks: 30, second_ship: true, look_at: "rebuilt" },
        },
      },
      {
        id: "no-single-answer",
        label: "There is no single answer",
        feedback:
          'Thinkers have argued about this for about two thousand years. The puzzle shows that "the same" can mean more than one thing.',
        visual: { kind: "ship", params: { new_planks: 30, second_ship: true, look_at: "both" } },
      },
    ],
  },
};

/** Every state of a lesson on the stage, in the order a reader meets them. */
const STATES = [
  "the opening",
  "scene old-ship",
  "scene one-plank",
  "scene all-planks",
  "scene second-ship",
  "the question",
  "answer repaired-ship",
  "answer old-planks-ship",
  "answer no-single-answer",
];
const PARTS = ["part 1", "part 2", "part 3", "part 4"];

/** An answer the server never sends, to test that the page does not lean on the server alone. */
interface Wrong {
  /** The parts carry sound addresses although the mode allows no sound. */
  sound?: boolean;
  /** The answer allows what this other mode allows. */
  allows?: Mode;
}

/** The lesson as the server sends it for a mode. */
function answerFor(mode: Mode, wrong: Wrong = {}) {
  const allows = ALLOWS[wrong.allows ?? mode];
  return {
    mode,
    allows,
    requested_language: "en",
    language: "en",
    ...SHIP,
    core_steps: SHIP.core_steps.map((scene) =>
      allows.audio || wrong.sound
        ? { ...scene, audio: `/api/audio?slug=ship-of-theseus&scene=${scene.id}&lang=en` }
        : scene,
    ),
  };
}

/** Stands in for the server, and returns the list of addresses the page asks it for. */
function serve(wrongInNoAudio: Wrong = {}): string[] {
  const asked: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      asked.push(url);
      if (url.startsWith("/api/modules")) {
        return new Response(JSON.stringify(LIST));
      }
      if (url.startsWith("/api/languages")) {
        return new Response(JSON.stringify(["en"]));
      }
      const mode = new URLSearchParams(url.split("?")[1]).get("mode") as Mode;
      return new Response(
        JSON.stringify(answerFor(mode, mode === "no_audio" ? wrongInNoAudio : {})),
      );
    }),
  );
  return asked;
}

/**
 * Watches every way a page can make sound, also the ways that leave no element on the page:
 * a sound element that is never added to it, the Web Audio API, the browser's own voice.
 * Returns the list of what was used. A page that makes no sound leaves it empty.
 */
function watchSound(): string[] {
  const used: string[] = [];
  const play = HTMLMediaElement.prototype.play;
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    used.push("play()");
    return play.call(this);
  });
  vi.spyOn(HTMLMediaElement.prototype, "src", "set").mockImplementation(() => {
    used.push("a sound address given to an element");
  });
  vi.stubGlobal(
    "Audio",
    new Proxy(window.Audio, {
      construct(target, parts) {
        used.push("new Audio()");
        return new target(...(parts as [string?]));
      },
    }),
  );
  // The test browser has neither of these, so a page that reached for one would only crash.
  const record = (name: string) =>
    class {
      constructor() {
        used.push(name);
      }
    };
  vi.stubGlobal("AudioContext", record("new AudioContext()"));
  vi.stubGlobal("webkitAudioContext", record("new webkitAudioContext()"));
  vi.stubGlobal("SpeechSynthesisUtterance", class {});
  vi.stubGlobal("speechSynthesis", { speak: () => used.push("speechSynthesis.speak()") });
  return used;
}

afterEach(() => {
  vi.restoreAllMocks();
});

function open(address: string) {
  window.history.replaceState(null, "", address);
  render(<App />);
}

const forbidden = () => document.querySelector(FORBIDDEN_IN_NO_AUDIO);
const stages = () => document.querySelectorAll("canvas").length;
const player = () => screen.queryByRole("button", { name: /^(Play|Pause)$/ }) !== null;
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

/** Walks a lesson on the stage: the opening, each scene, the question, each answer. */
async function walkStage(check: (where: string) => void) {
  await screen.findByRole("button", { name: "Begin" });
  check("the opening");
  press("Begin");
  for (const scene of SHIP.core_steps) {
    // The card proves the walk is where it says it is.
    expect(screen.getByText(scene.text)).toBeDefined();
    check(`scene ${scene.id}`);
    press("Next");
  }
  expect(screen.getByText(SHIP.interactive_challenge.prompt)).toBeDefined();
  check("the question");
  for (const option of SHIP.interactive_challenge.options) {
    press(option.label);
    expect(screen.getByText(option.feedback)).toBeDefined();
    check(`answer ${option.id}`);
  }
}

/** Walks a lesson in the listening view, part by part. */
async function walkParts(check: (where: string) => void) {
  const parts = SHIP.core_steps.length;
  for (let part = 1; part <= parts; part += 1) {
    await screen.findByText(`Part ${part} of ${parts}`);
    check(`part ${part}`);
    if (part < parts) {
      press("Next part");
    }
  }
}

test("No audio: from the lesson list to the last answer, the page holds none of the forbidden elements", async () => {
  // The parts carry sound addresses here, which the server never sends in this mode.
  serve({ sound: true });
  open("/?mode=no_audio");
  const lesson = await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(forbidden()).toBeNull();
  fireEvent.click(lesson);

  const seen: string[] = [];
  await walkStage((where) => {
    seen.push(where);
    expect(forbidden(), where).toBeNull();
  });

  expect(seen).toEqual(STATES);
});

test("No audio: through a whole lesson no sound is loaded, played or made in any way, though the answer carries sound", async () => {
  const used = watchSound();
  const asked = serve({ sound: true });
  open("/?module=ship-of-theseus&mode=no_audio");

  const seen: string[] = [];
  await walkStage((where) => seen.push(where));

  expect(seen).toEqual(STATES);
  expect(used).toEqual([]);
  expect(asked.filter((url) => url.includes("/api/audio"))).toEqual([]);
  // The lesson was asked for, so the empty lists above are not those of a page that did nothing.
  expect(asked).toContain("/api/module?slug=ship-of-theseus&mode=no_audio&lang=en");
});

test("No audio: an answer that wrongly allows sound and captions still gets neither", async () => {
  // FR-2.3: the page's own mode has the last word. This is the Audio-only answer, sent by mistake.
  const used = watchSound();
  serve({ allows: "audio_only" });
  open("/?module=ship-of-theseus&mode=no_audio");

  const seen: string[] = [];
  await walkParts((where) => {
    seen.push(where);
    expect(forbidden(), where).toBeNull();
  });

  expect(seen).toEqual(PARTS);
  expect(used).toEqual([]);
});

test("Audio only: no part of a lesson shows a stage, and every part with sound has the player", async () => {
  serve();
  open("/?module=ship-of-theseus&mode=audio_only");

  const seen: string[] = [];
  await walkParts((where) => {
    seen.push(where);
    expect(stages(), where).toBe(0);
    expect(player(), where).toBe(true);
  });

  expect(seen).toEqual(PARTS);
  expect(screen.queryByRole("button", { name: "Begin" })).toBeNull();
});

test.each(["interactive", "no_audio"] as const)(
  "%s: every step of a lesson shows one stage and never the player",
  async (mode) => {
    serve();
    open(`/?module=ship-of-theseus&mode=${mode}`);

    const seen: string[] = [];
    await walkStage((where) => {
      seen.push(where);
      expect(stages(), where).toBe(1);
      expect(player(), where).toBe(false);
      expect(screen.queryByRole("slider", { name: "Position in this part" }), where).toBeNull();
    });

    expect(seen).toEqual(STATES);
  },
);

const SWITCHES: [Mode, Mode][] = [
  ["interactive", "audio_only"],
  ["interactive", "no_audio"],
  ["audio_only", "interactive"],
  ["audio_only", "no_audio"],
  ["no_audio", "interactive"],
  ["no_audio", "audio_only"],
];

/** The address of the lesson's second scene in a mode. Interactive is the mode left unsaid. */
const secondScene = (mode: Mode) =>
  `?module=ship-of-theseus&scene=one-plank${mode === "interactive" ? "" : `&mode=${mode}`}`;

/** Waits for the second scene: its part in the listening view, or its card on the stage. */
const atSecondScene = (mode: Mode) =>
  screen.findByText(mode === "audio_only" ? "Part 2 of 4" : SHIP.core_steps[1].text);

test.each(SWITCHES)(
  "a switch from %s to %s in mid-lesson shows only what the new mode shows, at the same place",
  async (from, to) => {
    serve();
    open(`/${secondScene(from)}`);
    await atSecondScene(from);
    // Leaving Audio only there is the most to leave behind: sound playing and the words on.
    let sound: HTMLAudioElement | null = null;
    if (from === "audio_only") {
      press("Play");
      fireEvent.click(screen.getByRole("checkbox", { name: "Show the words" }));
      sound = document.querySelector("audio");
      expect(sound?.paused).toBe(false);
    }

    fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: to } });
    await atSecondScene(to);

    expect(stages()).toBe(SHOWS[to].stages);
    expect(player()).toBe(SHOWS[to].player);
    expect(window.location.search).toBe(secondScene(to));
    // Nothing of the old mode comes along: not its words, not its sound.
    expect(document.querySelector("[class*='caption' i]")).toBeNull();
    if (sound) {
      expect(sound.paused).toBe(true);
      expect(sound.getAttribute("src")).toBeNull();
    }
    if (to === "no_audio") {
      expect(forbidden()).toBeNull();
    }
  },
);

test("leaving a playing lesson for the lesson list stops the sound and unloads it", async () => {
  serve();
  open("/?module=ship-of-theseus&mode=audio_only");
  await screen.findByText("Part 1 of 4");
  press("Play");
  const sound = document.querySelector("audio") as HTMLAudioElement;
  expect(sound.paused).toBe(false);

  fireEvent.click(screen.getByRole("link", { name: "All lessons" }));

  expect(sound.paused).toBe(true);
  expect(sound.getAttribute("src")).toBeNull();
  await screen.findByRole("link", { name: /The Ship of Theseus/ });
});

test("turning Sound on in Interactive mode and switching to No audio immediately stops and removes audio", async () => {
  serve();
  open(`/${secondScene("interactive")}`);
  await atSecondScene("interactive");

  press("Sound off");
  const sound = document.querySelector("audio") as HTMLAudioElement;
  expect(sound.paused).toBe(false);
  expect(sound.getAttribute("src")).toBe("/api/audio?slug=ship-of-theseus&scene=one-plank&lang=en");

  fireEvent.change(screen.getByRole("combobox", { name: "Mode" }), { target: { value: "no_audio" } });
  await atSecondScene("no_audio");

  expect(sound.paused).toBe(true);
  expect(sound.getAttribute("src")).toBeNull();
  expect(document.querySelector("audio")).toBeNull();
  expect(forbidden()).toBeNull();
});

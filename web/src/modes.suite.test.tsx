/**
 * The cross-mode suite, page half. It drives the whole app through a lesson in each mode and
 * across every switch between modes, on answers shaped as the server sends them.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { App } from "./App";
import { sceneFor } from "./stage/scenes";
import { FORBIDDEN_IN_NO_AUDIO } from "./test-guard";

type Mode = "interactive" | "audio_only" | "no_audio";

interface RawScene {
  id: string;
  text: string;
  audio?: string;
  visual: { kind: string; params: Record<string, number | string | boolean> };
  parameter?: { name: string; min: number; max: number; step: number; default: number };
}

interface RawOption {
  id: string;
  label: string;
  feedback: string;
  visual?: { kind: string; params: Record<string, number | string | boolean> };
}

interface RawTranslation {
  title: string;
  one_line_hook: string;
  everyday_analogy: string;
  core_steps: Record<string, { text: string; audio?: string }>;
  interactive_challenge: {
    prompt: string;
    options?: Record<string, { label: string; feedback: string }>;
  };
  sources?: { work: string; author?: string; period?: string; note?: string }[];
  timeline?: { period: string; event: string }[];
  deeper_notes?: string;
}

interface RawModule {
  id: string;
  slug: string;
  category: string;
  tradition: string;
  title: string;
  one_line_hook: string;
  everyday_analogy: string;
  core_steps: RawScene[];
  interactive_challenge: {
    kind: string;
    prompt: string;
    visual?: { kind: string; params: Record<string, number | string | boolean> };
    options?: RawOption[];
  };
  sources?: { work: string; author?: string; period?: string; note?: string }[];
  timeline?: { period: string; event: string }[];
  deeper_notes?: string;
  translations?: Record<string, RawTranslation>;
}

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

// Real shipped content from content/modules/*.json so frontend contract tests track actual JSON files.
const RAW_MODULE_MAP = import.meta.glob<RawModule>("../../content/modules/*.json", {
  eager: true,
  import: "default",
});

const MODULES: RawModule[] = Object.keys(RAW_MODULE_MAP)
  .sort()
  .map((path) => RAW_MODULE_MAP[path]);

const MODULES_BY_SLUG: Record<string, RawModule> = Object.fromEntries(
  MODULES.map((mod) => [mod.slug, mod]),
);

const LANGUAGES = [
  "en",
  ...Array.from(
    new Set(MODULES.flatMap((mod) => Object.keys(mod.translations ?? {}))),
  ).sort(),
];

function summaryFor(mod: RawModule, lang: string) {
  const tr = lang !== "en" ? mod.translations?.[lang] : undefined;
  return {
    id: mod.id,
    slug: mod.slug,
    category: mod.category,
    tradition: mod.tradition,
    title: tr ? tr.title : mod.title,
    one_line_hook: tr ? tr.one_line_hook : mod.one_line_hook,
    language: tr ? lang : "en",
  };
}

const SHIP = MODULES_BY_SLUG["ship-of-theseus"];

/** Every state of a lesson on the stage, in the order a reader meets them. */
const STATES = [
  "the opening",
  ...SHIP.core_steps.map((scene) => `scene ${scene.id}`),
  "the question",
  ...(SHIP.interactive_challenge.options ?? []).map((option) => `answer ${option.id}`),
];
const PARTS = SHIP.core_steps.map((_, index) => `part ${index + 1}`);

/** An answer the server never sends, to test that the page does not lean on the server alone. */
interface Wrong {
  /** The parts carry sound addresses although the mode allows no sound. */
  sound?: boolean;
  /** The answer allows what this other mode allows. */
  allows?: Mode;
}

/** The lesson as the server sends it for a mode, derived from real content JSON. */
function answerFor(mod: RawModule, mode: Mode, lang = "en", wrong: Wrong = {}) {
  const allows = ALLOWS[wrong.allows ?? mode];
  const tr = lang !== "en" ? mod.translations?.[lang] : undefined;
  const served = tr ? lang : "en";
  const { translations: _omit, ...base } = mod;
  return {
    mode,
    allows,
    requested_language: lang,
    language: served,
    ...base,
    ...(tr
      ? {
          title: tr.title,
          one_line_hook: tr.one_line_hook,
          everyday_analogy: tr.everyday_analogy,
          sources: tr.sources ?? base.sources,
          timeline: tr.timeline ?? base.timeline,
          deeper_notes: tr.deeper_notes ?? base.deeper_notes,
          interactive_challenge: {
            ...base.interactive_challenge,
            prompt: tr.interactive_challenge.prompt,
            options: base.interactive_challenge.options?.map((option) => {
              const translatedOption = tr.interactive_challenge.options?.[option.id];
              return translatedOption ? { ...option, ...translatedOption } : option;
            }),
          },
        }
      : {}),
    core_steps: mod.core_steps.map(({ audio: _rawAudio, ...scene }) => {
      const text = tr ? (tr.core_steps[scene.id]?.text ?? scene.text) : scene.text;
      const hasTranslatedAudio = tr ? Boolean(tr.core_steps[scene.id]?.audio) : true;
      return (allows.audio && hasTranslatedAudio) || wrong.sound
        ? { ...scene, text, audio: `/api/audio?slug=${mod.slug}&scene=${scene.id}&lang=${served}` }
        : { ...scene, text };
    }),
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
        const lang = new URLSearchParams(url.split("?")[1] ?? "").get("lang") ?? "en";
        return new Response(JSON.stringify(MODULES.map((mod) => summaryFor(mod, lang))));
      }
      if (url.startsWith("/api/languages")) {
        return new Response(JSON.stringify(LANGUAGES));
      }
      const params = new URLSearchParams(url.split("?")[1]);
      const slug = params.get("slug") ?? "ship-of-theseus";
      const mode = (params.get("mode") ?? "interactive") as Mode;
      const lang = params.get("lang") ?? "en";
      const mod = MODULES_BY_SLUG[slug];
      if (!mod) {
        return new Response(JSON.stringify({ detail: "not found" }), { status: 404 });
      }
      return new Response(
        JSON.stringify(answerFor(mod, mode, lang, mode === "no_audio" ? wrongInNoAudio : {})),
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
const stages = () => document.querySelectorAll("canvas.stage").length;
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
  for (const option of SHIP.interactive_challenge.options ?? []) {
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
  await screen.findByRole("tab", { name: "Greek" });
  fireEvent.click(screen.getByRole("tab", { name: "Greek" }));
  for (let i = 0; i < 8 && !screen.queryByRole("link", { name: /The Ship of Theseus/ }); i += 1) {
    fireEvent.click(screen.getByRole("button", { name: "Next philosophy" }));
  }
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
  await screen.findByRole("link", { name: new RegExp(MODULES[0].title) });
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

test("all shipped content/modules/*.json satisfy frontend stage, slider, and challenge contracts", () => {
  expect(MODULES.length).toBe(40);
  expect(MODULES.filter((mod) => mod.category === "philosopher").length).toBe(20);
  for (const mod of MODULES) {
    expect(mod.core_steps.length).toBeGreaterThanOrEqual(3);
    for (const scene of mod.core_steps) {
      expect(sceneFor(scene.visual.kind), `${mod.id}/${scene.id}`).toBeDefined();
      if (scene.parameter) {
        expect(scene.parameter.min).toBeLessThan(scene.parameter.max);
        expect(scene.parameter.step).toBeGreaterThan(0);
        expect(scene.parameter.default).toBeGreaterThanOrEqual(scene.parameter.min);
        expect(scene.parameter.default).toBeLessThanOrEqual(scene.parameter.max);
      }
    }
    if (mod.interactive_challenge.kind === "decision") {
      expect((mod.interactive_challenge.options ?? []).length).toBeGreaterThanOrEqual(2);
      if (mod.interactive_challenge.visual) {
        expect(sceneFor(mod.interactive_challenge.visual.kind)).toBeDefined();
      }
      for (const option of mod.interactive_challenge.options ?? []) {
        if (option.visual) {
          expect(sceneFor(option.visual.kind)).toBeDefined();
        }
      }
    }
  }
});

test.each(MODULES.map((mod) => [mod.slug, mod] as const))(
  "real module %s opens cleanly in No audio with stage, Go Deeper, and zero forbidden elements",
  async (slug, mod) => {
    serve();
    window.history.replaceState(null, "", `/?module=${slug}&mode=no_audio`);
    const view = render(<App />);

    const heading = await screen.findByRole("heading", { level: 1, name: mod.title });
    expect(heading).toBeDefined();
    expect(stages()).toBe(1);
    expect(screen.getByRole("button", { name: "Begin" })).toBeDefined();
    expect(screen.getByRole("button", { name: /Go Deeper/ })).toBeDefined();
    expect(forbidden()).toBeNull();
    view.unmount();
  },
);

test("all 12 modules ship Hindi translations and untranslated language requests show fallback notice", async () => {
  for (const mod of MODULES) {
    const hi = mod.translations?.hi;
    expect(hi, `${mod.id} missing Hindi translation`).toBeDefined();
    expect(Object.keys(hi?.core_steps ?? {}).sort()).toEqual(
      mod.core_steps.map((s) => s.id).sort(),
    );
  }

  serve();
  window.history.replaceState(null, "", "/?module=platos-cave&mode=no_audio&lang=hi");
  const hindiView = render(<App />);

  await screen.findByRole("heading", { level: 1, name: "प्लेटो की गुफा" });
  expect(screen.queryByRole("note")).toBeNull();
  hindiView.unmount();

  window.history.replaceState(null, "", "/?module=platos-cave&mode=no_audio&lang=ta");
  const fallbackView = render(<App />);
  await screen.findByRole("heading", { level: 1, name: "Plato's Cave" });
  const note = screen.getByRole("note");
  expect(note.getAttribute("lang")).toBe("en");
  expect(note.textContent).toBe("This lesson is not in Tamil yet. It is shown in English.");
  fallbackView.unmount();
});

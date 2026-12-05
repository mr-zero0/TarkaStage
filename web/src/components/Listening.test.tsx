import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { Address } from "../address";
import type { Lesson, Scene } from "../api/modules";
import { navigate } from "../useAddress";
import { Listening } from "./Listening";

const soundOf = (scene: string) => `/api/audio?slug=the-ship&scene=${scene}&lang=en`;

const PARTS: Scene[] = [
  { id: "old-ship", text: "A hero sailed home in a wooden ship." },
  { id: "one-plank", text: "One plank rots. Workers swap it." },
  { id: "all-planks", text: "One day, no old wood is left." },
].map((part, planks) => ({
  ...part,
  visual: { kind: "ship", params: { new_planks: planks } },
  audio: soundOf(part.id),
}));

/** The same parts as a lesson that has no sound files yet. */
const SILENT: Scene[] = PARTS.map(({ audio: _audio, ...part }) => part);

const LESSON: Lesson = {
  slug: "the-ship",
  title: "The Ship of Theseus",
  oneLineHook: "If every part of a thing is replaced, is it still the same thing?",
  everydayAnalogy: "You replace your phone's screen, then its battery, then its back cover.",
  language: "en",
  requestedLanguage: "en",
  allows: { visuals: false, audio: true, captions: true },
  coreSteps: PARTS,
};

type LessonAddress = Address & { module: string };
const ADDRESS: LessonAddress = { module: "the-ship", scene: null, mode: "audio_only", lang: "en" };
const LIST = "/?mode=audio_only";

function listen(scenes = PARTS, changes: Partial<Lesson> = {}, address = ADDRESS) {
  window.history.replaceState(null, "", "/?module=the-ship&mode=audio_only");
  return render(
    <Listening
      lesson={{ ...LESSON, coreSteps: scenes, ...changes }}
      scenes={scenes}
      address={address}
      listAddress={LIST}
    />,
  );
}

const sound = () => document.querySelector("audio") as HTMLAudioElement;
const button = (name: string) => screen.getByRole("button", { name });

test("the listening view shows the lesson's title and the part it is on, and no stage", () => {
  listen();

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The Ship of Theseus");
  expect(screen.getByText("Part 1 of 3")).toBeDefined();
  expect(document.querySelector("canvas.stage")).toBeNull();
  expect(document.querySelector(".listening-backdrop")).not.toBeNull();
  // Only the title and the player: the hook and the analogy have no sound of their own.
  expect(screen.queryByText(LESSON.oneLineHook)).toBeNull();
  expect(screen.queryByText(LESSON.everydayAnalogy)).toBeNull();
});

test("a part with a sound file gets a player that loads that part's sound", () => {
  listen();

  expect(sound().getAttribute("src")).toBe(soundOf("old-ship"));
  expect(button("Play")).toBeDefined();
  expect(screen.getByRole("slider", { name: "Position in this part" })).toBeDefined();
});

test("a part with no sound file shows its words to read, with no player and no error", () => {
  listen(SILENT);

  expect(screen.getByText("A hero sailed home in a wooden ship.")).toBeDefined();
  expect(document.querySelector("audio")).toBeNull();
  expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
  expect(screen.queryByRole("slider")).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("the words of a part with sound stay off the page until the listener asks for them", () => {
  listen();
  expect(screen.queryByText("A hero sailed home in a wooden ship.")).toBeNull();

  fireEvent.click(screen.getByRole("checkbox", { name: "Show the words" }));
  const words = screen.getByText("A hero sailed home in a wooden ship.");
  // Named as a caption, so the no-audio guard would catch it in the one mode that forbids it.
  expect(words.className).toContain("caption");
  expect(words.getAttribute("lang")).toBe("en");

  fireEvent.click(screen.getByRole("checkbox", { name: "Show the words" }));
  expect(screen.queryByText("A hero sailed home in a wooden ship.")).toBeNull();
});

test("the choice to show the words lasts across parts, and stays out of the address and of storage", () => {
  listen();

  fireEvent.click(screen.getByRole("checkbox", { name: "Show the words" }));
  expect(window.location.search).toBe("?module=the-ship&mode=audio_only");
  fireEvent.click(button("Next part"));

  expect(screen.getByText("One plank rots. Workers swap it.")).toBeDefined();
  expect(window.location.search).toBe("?module=the-ship&scene=one-plank&mode=audio_only");
  expect(window.localStorage.length + window.sessionStorage.length).toBe(0);
});

test("Play starts the sound and turns into Pause, and Pause stops it", async () => {
  listen();

  fireEvent.click(button("Play"));
  expect(sound().paused).toBe(false);

  fireEvent.click(await screen.findByRole("button", { name: "Pause" }));
  expect(sound().paused).toBe(true);
  expect(await screen.findByRole("button", { name: "Play" })).toBeDefined();
});

test("Next part and Previous part move through the parts, and neither end has a button past it", () => {
  listen();
  expect(screen.queryByRole("button", { name: "Previous part" })).toBeNull();

  fireEvent.click(button("Next part"));
  expect(screen.getByText("Part 2 of 3")).toBeDefined();
  expect(sound().getAttribute("src")).toBe(soundOf("one-plank"));

  fireEvent.click(button("Next part"));
  expect(screen.getByText("Part 3 of 3")).toBeDefined();
  expect(screen.queryByRole("button", { name: "Next part" })).toBeNull();

  fireEvent.click(button("Previous part"));
  expect(screen.getByText("Part 2 of 3")).toBeDefined();
});

test("an address that names a scene opens on that part", () => {
  listen(PARTS, {}, { ...ADDRESS, scene: "all-planks" });

  expect(screen.getByText("Part 3 of 3")).toBeDefined();
  expect(sound().getAttribute("src")).toBe(soundOf("all-planks"));
});

test("an address at the lesson's closing question opens on the last part", () => {
  // The question has no sound, so the nearest thing to listen to is the part before it.
  listen(PARTS, {}, { ...ADDRESS, challenge: true });

  expect(screen.getByText("Part 3 of 3")).toBeDefined();
});

test("when a part's sound ends, the next part starts playing by itself", () => {
  listen();
  fireEvent.click(button("Play"));

  fireEvent.ended(sound());

  expect(screen.getByText("Part 2 of 3")).toBeDefined();
  expect(sound().getAttribute("src")).toBe(soundOf("one-plank"));
  expect(sound().paused).toBe(false);
});

test("when the last part's sound ends, the player stops there", () => {
  listen(PARTS, {}, { ...ADDRESS, scene: "all-planks" });
  fireEvent.click(button("Play"));

  fireEvent.ended(sound());
  expect(screen.getByText("Part 3 of 3")).toBeDefined();
  // The button offers Play again, whether or not the browser reports a pause of its own.
  expect(button("Play")).toBeDefined();

  // Going back does not start the sound again by itself.
  fireEvent.click(button("Previous part"));
  expect(sound().paused).toBe(true);
});

test("a listener who has not pressed Play is not played to on the next part", () => {
  listen();

  fireEvent.click(button("Next part"));

  expect(sound().paused).toBe(true);
});

test("a listener who is listening keeps listening when they move to another part", () => {
  listen();
  fireEvent.click(button("Play"));

  fireEvent.click(button("Next part"));

  expect(sound().paused).toBe(false);
});

test("a listener who paused stays paused when they move to another part", async () => {
  listen();
  fireEvent.click(button("Play"));
  fireEvent.click(await screen.findByRole("button", { name: "Pause" }));

  fireEvent.click(button("Next part"));

  expect(sound().paused).toBe(true);
});

test("the scrubber follows the sound, and moving it moves the sound", () => {
  listen();
  const playing = sound();
  // The test browser never loads a file, so the length is given by hand.
  Object.defineProperty(playing, "duration", { configurable: true, value: 31 });
  fireEvent.durationChange(playing);
  playing.currentTime = 7;
  fireEvent.timeUpdate(playing);

  const scrubber = screen.getByRole("slider", { name: "Position in this part" }) as HTMLInputElement;
  expect(scrubber.max).toBe("31");
  expect(scrubber.value).toBe("7");
  expect(scrubber.getAttribute("aria-valuetext")).toBe("0:07 of 0:31");
  expect(screen.getByText("0:07 / 0:31")).toBeDefined();

  fireEvent.change(scrubber, { target: { value: "12" } });
  expect(playing.currentTime).toBe(12);
  expect(scrubber.value).toBe("12");
});

test("before the sound's length is known, the clock reads zero, not a broken number", () => {
  listen();

  expect(screen.getByText("0:00 / 0:00")).toBeDefined();
});

test("a part that is read is announced to a screen reader", () => {
  listen(SILENT);
  expect(screen.getByText("Part 1 of 3").parentElement?.getAttribute("aria-live")).toBe("polite");
});

test("a part with sound is not announced over its own sound", () => {
  listen();
  expect(screen.getByText("Part 1 of 3").parentElement?.getAttribute("aria-live")).toBe("off");
});

test("a new part's clock starts from nothing until its own length arrives", () => {
  listen();
  const playing = sound();
  Object.defineProperty(playing, "duration", { configurable: true, value: 31 });
  fireEvent.durationChange(playing);
  playing.currentTime = 7;
  fireEvent.timeUpdate(playing);
  // A real browser reports the next sound's length a moment after it is asked for. The test
  // browser reports it at once, so that report is held back here.
  const dispatch = playing.dispatchEvent.bind(playing);
  playing.dispatchEvent = (event: Event) => event.type === "durationchange" || dispatch(event);

  fireEvent.click(button("Next part"));

  expect(screen.getByText("0:00 / 0:00")).toBeDefined();
});

test("leaving the listening view stops the sound and unloads it", () => {
  const { unmount } = listen();
  fireEvent.click(button("Play"));
  const playing = sound();
  let emptied = false;
  playing.addEventListener("emptied", () => {
    emptied = true;
  });

  unmount();

  expect(playing.paused).toBe(true);
  expect(playing.getAttribute("src")).toBeNull();
  // Taking the address away is not enough: the element is told to drop what it had loaded.
  expect(emptied).toBe(true);
});

test("sound that fails to load gives way to the part's words, with no error shown", () => {
  listen();

  fireEvent.error(sound());

  expect(screen.getByText("A hero sailed home in a wooden ship.")).toBeDefined();
  expect(document.querySelector("audio")).toBeNull();
  expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("after a sound that failed, the next part's sound is tried afresh", () => {
  listen();
  fireEvent.error(sound());

  fireEvent.click(button("Next part"));

  expect(sound().getAttribute("src")).toBe(soundOf("one-plank"));
});

test("sound is not loaded when the server's answer does not allow it", () => {
  listen(PARTS, { allows: { visuals: false, audio: false, captions: false } });

  expect(document.querySelector("audio")).toBeNull();
  expect(screen.getByText("A hero sailed home in a wooden ship.")).toBeDefined();
  // Words read in place of sound are the lesson's text, not a caption.
  expect(document.querySelector("[class*='caption' i]")).toBeNull();
});

test("when the page's own mode is No audio, it makes no sound or caption, whatever the answer allows", () => {
  // FR-2.3. The server never sends this answer for No audio; the page does not lean on that.
  listen(PARTS, {}, { ...ADDRESS, mode: "no_audio" });

  expect(document.querySelector("audio")).toBeNull();
  expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(document.querySelector("[class*='caption' i]")).toBeNull();
  // The part can still be read: lesson text, not a caption.
  expect(screen.getByText("A hero sailed home in a wooden ship.")).toBeDefined();
});

test("where the answer does not allow captions, the listener is not offered the words", () => {
  listen(PARTS, { allows: { visuals: false, audio: true, captions: false } });

  expect(button("Play")).toBeDefined();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.queryByText("A hero sailed home in a wooden ship.")).toBeNull();
});

test("the lesson's words carry their language, and the labels stay out of it", () => {
  listen(SILENT, { language: "hi", requestedLanguage: "hi", title: "थीसियस का जहाज़" });

  const title = screen.getByRole("heading", { level: 1 });
  expect(title.closest("[lang]")?.getAttribute("lang")).toBe("hi");
  const words = screen.getByText("A hero sailed home in a wooden ship.");
  expect(words.closest("[lang]")?.getAttribute("lang")).toBe("hi");

  expect(button("Next part").closest("[lang='hi']")).toBeNull();
  expect(screen.getByText("Part 1 of 3").closest("[lang='hi']")).toBeNull();
});

test("when English is served for another language, the view says so in one line", () => {
  listen(PARTS, { requestedLanguage: "ta", language: "en" });

  expect(screen.getByRole("note").textContent).toBe(
    "This lesson is not in Tamil yet. It is shown in English.",
  );
});

test("All lessons leads back to the list", () => {
  listen();

  expect(screen.getByRole("link", { name: "All lessons" }).getAttribute("href")).toBe(LIST);
});

test("when the last part takes away the button that held the focus, the focus moves to the part", () => {
  listen(SILENT, {}, { ...ADDRESS, scene: "one-plank" });
  const next = button("Next part");
  next.focus();

  fireEvent.click(next);

  // The block itself, not the page around it: the page's text holds the same words.
  expect(document.activeElement).toBe(screen.getByText("Part 3 of 3").parentElement);
});

test("reached without a reload, the listening view takes the keyboard focus and is named by the lesson", () => {
  navigate("/?module=the-ship&mode=audio_only");

  listen();

  expect(document.activeElement).toBe(screen.getByRole("main", { name: "The Ship of Theseus" }));
});

test("a lesson with no parts shows its title and nothing to play or step through", () => {
  listen([]);

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The Ship of Theseus");
  expect(screen.queryByText(/^Part /)).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

test("arrow keys step between parts unless focus is on the scrubber", () => {
  listen();

  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(screen.getByText("Part 2 of 3")).toBeDefined();

  const slider = screen.getByRole("slider", { name: "Position in this part" });
  fireEvent.keyDown(slider, { key: "ArrowLeft" });
  expect(screen.getByText("Part 2 of 3")).toBeDefined();

  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(screen.getByText("Part 1 of 3")).toBeDefined();
});

test("shows step indicator dots matching the parts count", () => {
  const { container } = listen();

  expect(container.querySelectorAll(".listening .dots span").length).toBe(3);
  expect(container.querySelector(".listening .dots .on")).not.toBeNull();
  expect(container.querySelector(".listening-rail-fill")).not.toBeNull();
});

test("supports 10-second jump controls and playback speed selection when sound is active", () => {
  listen();
  const playing = sound();
  Object.defineProperty(playing, "duration", { configurable: true, value: 30 });
  fireEvent.durationChange(playing);
  playing.currentTime = 12;
  fireEvent.timeUpdate(playing);

  fireEvent.click(button("Forward 10 seconds"));
  expect(playing.currentTime).toBe(22);

  fireEvent.click(button("Back 10 seconds"));
  expect(playing.currentTime).toBe(12);

  const speed = screen.getByRole("combobox", { name: "Playback speed" }) as HTMLSelectElement;
  fireEvent.change(speed, { target: { value: "1.25" } });
  expect(playing.playbackRate).toBe(1.25);
});

test("when Show the words is checked, cues highlight live in sync with audio currentTime", () => {
  const SYNCED = [
    {
      ...PARTS[0],
      text: "First line plays. Second line follows.",
      cues: [
        { text: "First line plays. ", start: 0, end: 2.0 },
        { text: "Second line follows.", start: 2.15, end: 4.5 },
      ],
    },
    ...PARTS.slice(1),
  ];
  const { container } = listen(SYNCED);
  fireEvent.click(screen.getByRole("checkbox", { name: "Show the words" }));
  fireEvent.click(button("Play"));

  const lines = () => container.querySelectorAll(".caption-line");
  expect(lines().length).toBe(2);
  expect(lines()[0].classList.contains("is-active")).toBe(true);
  expect(lines()[1].classList.contains("is-active")).toBe(false);

  const el = sound();
  el.currentTime = 3.2;
  fireEvent.timeUpdate(el);

  expect(lines()[0].classList.contains("is-read")).toBe(true);
  expect(lines()[1].classList.contains("is-active")).toBe(true);
  expect(container.querySelector(".caption-word.is-word-active")).not.toBeNull();
});

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { TopBar, languageLabel } from "./TopBar";

const LESSON = { module: "the-ship", scene: null, mode: "interactive", lang: "en" } as const;

afterEach(() => {
  vi.restoreAllMocks();
});

function languagesAre(codes: unknown, status = 200) {
  const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(codes), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** Lets the language list arrive and the pills settle. */
const settle = () => act(async () => new Promise<void>((resolve) => setTimeout(resolve, 20)));

const pill = (name: string) => screen.getByRole("combobox", { name }) as HTMLSelectElement;
const choices = (select: HTMLSelectElement): (string | null)[] =>
  [...select.options].map((option) => option.textContent);

test("the mode pill shows the address's mode and offers all three modes", async () => {
  languagesAre(["en"]);

  render(<TopBar address={{ ...LESSON, mode: "no_audio" }} />);
  await settle();

  expect(pill("Mode").value).toBe("no_audio");
  expect(choices(pill("Mode"))).toEqual(["Interactive", "Audio only", "No audio"]);
});

test("choosing a mode rewrites the address in place and keeps the reader's place in the lesson", async () => {
  languagesAre(["en"]);
  // The lesson writes its own step into the address; the app's copy of the address has not heard.
  window.history.replaceState(null, "", "/?module=the-ship&step=challenge");
  const pushed = vi.spyOn(window.history, "pushState");
  render(<TopBar address={LESSON} />);
  await settle();

  fireEvent.change(pill("Mode"), { target: { value: "no_audio" } });

  expect(window.location.search).toBe("?module=the-ship&step=challenge&mode=no_audio");
  expect(pushed).not.toHaveBeenCalled();
});

test("the language pill stays hidden while only one language has lessons", async () => {
  const fetchMock = languagesAre(["en"]);

  render(<TopBar address={LESSON} />);
  await settle();

  expect(fetchMock.mock.calls[0][0]).toBe("/api/languages");
  expect(screen.queryByRole("combobox", { name: "Language" })).toBeNull();
});

test("with more than one language, the language pill lists them by name", async () => {
  languagesAre(["en", "hi"]);

  render(<TopBar address={{ ...LESSON, lang: "hi" }} />);
  await settle();

  const languages = pill("Language");
  expect(languages.value).toBe("hi");
  expect([...languages.options].map((option) => option.value)).toEqual(["en", "hi"]);
  expect(languages.options[0].textContent).toBe("English");
  expect(languages.options[1].textContent).not.toBe("hi");
});

test("choosing a language rewrites the address in place", async () => {
  languagesAre(["en", "hi"]);
  window.history.replaceState(null, "", "/?module=the-ship&scene=old-ship&mode=no_audio");
  const pushed = vi.spyOn(window.history, "pushState");
  render(<TopBar address={{ ...LESSON, mode: "no_audio" }} />);
  await settle();

  fireEvent.change(pill("Language"), { target: { value: "hi" } });

  expect(window.location.search).toBe("?module=the-ship&scene=old-ship&mode=no_audio&lang=hi");
  expect(pushed).not.toHaveBeenCalled();
});

test("a language typed into the address that has no lessons still shows as the current one", async () => {
  languagesAre(["en", "hi"]);

  render(<TopBar address={{ ...LESSON, lang: "ta" }} />);
  await settle();

  expect(pill("Language").value).toBe("ta");
  expect([...pill("Language").options].map((option) => option.value)).toEqual(["en", "hi", "ta"]);
});

test("when the language list cannot be fetched, the mode pill still works and nothing complains", async () => {
  languagesAre({ detail: "server text" }, 500);

  render(<TopBar address={LESSON} />);
  await settle();

  expect(pill("Mode").value).toBe("interactive");
  expect(screen.queryByRole("combobox", { name: "Language" })).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("the pills are words only: no picture stands for sound", async () => {
  languagesAre(["en", "hi"]);

  const { container } = render(<TopBar address={{ ...LESSON, mode: "no_audio" }} />);
  await settle();

  expect(container.querySelector("svg, img, [class*='icon' i], [class*='speaker' i]")).toBeNull();
});

test("a language is named in its own words where the browser knows them, in English if not, else by its code", () => {
  expect(languageLabel("en")).toEqual({ name: "English", lang: "en" });
  // No browser has words for this code: it is in the range kept for private use.
  expect(languageLabel("qqq")).toEqual({ name: "qqq", lang: "en" });
  expect(languageLabel("not a code")).toEqual({ name: "not a code", lang: "en" });
});

test("top-right Google Translate pill stays visible across modes without adding images or icons", async () => {
  languagesAre(["en"]);

  const { container } = render(<TopBar address={LESSON} />);
  await settle();

  const translator = pill("Translate Powered by Google");
  expect(translator.value).toBe("en");
  expect(container.textContent).toContain("Powered by Google");
  expect(translator.closest("[translate='no']")).not.toBeNull();

  fireEvent.change(translator, { target: { value: "hi" } });
  expect(translator.value).toBe("hi");
  expect(document.cookie).toContain("googtrans=/en/hi");
  expect(container.querySelector("svg, img, [class*='icon' i], [class*='speaker' i]")).toBeNull();

  fireEvent.change(translator, { target: { value: "en" } });
});

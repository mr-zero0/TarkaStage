import { afterEach, expect, test, vi } from "vitest";

import {
  TRANSLATE_LANGUAGES,
  applyGoogleTranslate,
  currentTranslateLang,
  resyncGoogleTranslate,
} from "./translate";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
  applyGoogleTranslate("en");
});

test("stores and reads Google Translate language selection via googtrans cookie", () => {
  applyGoogleTranslate("en");
  expect(currentTranslateLang()).toBe("en");

  applyGoogleTranslate("hi");
  expect(currentTranslateLang()).toBe("hi");

  applyGoogleTranslate("ta");
  expect(currentTranslateLang()).toBe("ta");

  applyGoogleTranslate("en");
  expect(currentTranslateLang()).toBe("en");
});

test("exposes English, Indian Scheduled languages, and major world languages", () => {
  const codes = new Set(TRANSLATE_LANGUAGES.map((item) => item.code));
  expect(codes.has("en")).toBe(true);
  expect(codes.has("hi")).toBe(true);
  expect(codes.has("ta")).toBe(true);
  expect(codes.has("bn")).toBe(true);
  expect(codes.has("es")).toBe(true);
});

test("resyncGoogleTranslate pulses the Google combo when newly loaded module content is untranslated", () => {
  vi.useFakeTimers();

  const mount = document.createElement("div");
  mount.id = "google_translate_element";
  const combo = document.createElement("select");
  combo.className = "goog-te-combo";
  for (const code of ["en", "hi"]) {
    const opt = document.createElement("option");
    opt.value = code;
    combo.appendChild(opt);
  }
  combo.value = "hi";
  const changes: string[] = [];
  combo.addEventListener("change", () => changes.push(combo.value));
  mount.appendChild(combo);
  document.body.appendChild(mount);

  const theatre = document.createElement("main");
  theatre.className = "theatre";
  theatre.innerHTML = `<div class="opening"><h1>Plato's Cave</h1></div>`;
  document.body.appendChild(theatre);

  applyGoogleTranslate("hi");
  resyncGoogleTranslate();
  vi.advanceTimersByTime(220);

  expect(changes).toContain("en");
  expect(changes.at(-1)).toBe("hi");
});

import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { LessonHeader } from "./LessonHeader";

const LESSON = {
  slug: "the-ship",
  title: "The Ship of Theseus",
  oneLineHook: "If every part of a thing is replaced, is it still the same thing?",
  everydayAnalogy: "You replace your phone's screen, then its battery, then its back cover.",
  language: "en",
  requestedLanguage: "en",
  coreSteps: [],
};

test("shows the lesson's title, hook and everyday analogy", () => {
  render(<LessonHeader lesson={LESSON} listAddress="/?mode=no_audio" />);

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The Ship of Theseus");
  expect(screen.getByText(LESSON.oneLineHook).tagName).toBe("P");
  expect(screen.getByText(LESSON.everydayAnalogy).tagName).toBe("P");
});

test("links back to the lesson list", () => {
  render(<LessonHeader lesson={LESSON} listAddress="/?mode=no_audio" />);

  expect(screen.getByRole("link", { name: "All lessons" }).getAttribute("href")).toBe(
    "/?mode=no_audio",
  );
});

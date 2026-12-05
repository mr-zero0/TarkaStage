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

test("says so when the lesson is shown in English for another language, and marks its text", () => {
  render(
    <LessonHeader lesson={{ ...LESSON, requestedLanguage: "ta" }} listAddress="/?lang=ta" />,
  );

  expect(screen.getByRole("note").textContent).toBe(
    "This lesson is not in Tamil yet. It is shown in English.",
  );
  expect(screen.getByRole("heading", { level: 1 }).closest("[lang]")?.getAttribute("lang")).toBe(
    "en",
  );
});

test("links back to the lesson list", () => {
  render(<LessonHeader lesson={LESSON} listAddress="/?mode=no_audio" />);

  expect(screen.getByRole("link", { name: "All lessons" }).getAttribute("href")).toBe(
    "/?mode=no_audio",
  );
});

test("displays tradition and category metadata when present", () => {
  render(
    <LessonHeader
      lesson={{ ...LESSON, tradition: "Greek", category: "thought" }}
      listAddress="/?mode=no_audio"
    />,
  );

  expect(screen.getByText("Greek · thought")).toBeDefined();
});

test("localizes the fallback language-note notice in Hindi when Hindi is requested", () => {
  render(
    <LessonHeader lesson={{ ...LESSON, requestedLanguage: "hi" }} listAddress="/?lang=hi" />,
  );

  const note = screen.getByRole("note");
  expect(note.getAttribute("lang")).toBe("hi");
  expect(note.textContent).toBe(
    "यह पाठ अभी हिन्दी में उपलब्ध नहीं है। इसे अंग्रेज़ी में दिखाया जा रहा है।",
  );
});

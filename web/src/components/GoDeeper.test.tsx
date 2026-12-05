import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { Lesson } from "../api/modules";
import { GoDeeper } from "./GoDeeper";

const BASE: Lesson = {
  slug: "ship-of-theseus",
  title: "The Ship of Theseus",
  oneLineHook: "If every part changes, is it the same thing?",
  everydayAnalogy: "You replace every part of a bike.",
  language: "en",
  requestedLanguage: "en",
  coreSteps: [],
};

const RICH: Lesson = {
  ...BASE,
  deeperNotes: "Separates numerical identity from shared material.",
  timeline: [
    { period: "c. 100 CE", event: "Plutarch records the harbor debate." },
    { period: "1655", event: "Hobbes adds the second rebuilt ship." },
  ],
  sources: [
    {
      work: "Life of Theseus",
      author: "Plutarch",
      period: "c. 100 CE",
      note: "Preserves the early Athenian puzzle.",
    },
  ],
};

test("renders nothing when no sources, timeline, or notes exist", () => {
  const { container } = render(<GoDeeper lesson={BASE} />);
  expect(container.firstChild).toBeNull();
});

test("keeps citations, timeline, and study notes hidden until Go Deeper is clicked", () => {
  render(<GoDeeper lesson={RICH} />);

  const toggle = screen.getByRole("button", { name: /Go Deeper/ });
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByText(/Plutarch records/)).toBeNull();
  expect(screen.queryByText(/Life of Theseus/)).toBeNull();
  expect(screen.queryByText(/Separates numerical identity/)).toBeNull();

  fireEvent.click(toggle);

  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByText(/Separates numerical identity/)).toBeDefined();
  expect(screen.getByText(/Plutarch records the harbor debate/)).toBeDefined();
  expect(screen.getByText(/Life of Theseus/)).toBeDefined();

  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
});

test("collapses again when switching to a different lesson", () => {
  const { rerender } = render(<GoDeeper lesson={RICH} />);
  const toggle = screen.getByRole("button", { name: /Go Deeper/ });
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-expanded")).toBe("true");

  rerender(<GoDeeper lesson={{ ...RICH, slug: "stoic-control", title: "Stoic Control" }} />);
  expect(screen.getByRole("button", { name: /Go Deeper/ }).getAttribute("aria-expanded")).toBe(
    "false",
  );
});

test("renders localized Go Deeper section headings when lesson language is Hindi", () => {
  render(<GoDeeper lesson={{ ...RICH, language: "hi", requestedLanguage: "hi" }} />);
  fireEvent.click(screen.getByRole("button", { name: /Go Deeper/ }));

  expect(screen.getByRole("heading", { name: "अध्ययन टिप्पणी" })).toBeDefined();
  expect(screen.getByRole("heading", { name: "ऐतिहासिक समयरेखा" })).toBeDefined();
  expect(screen.getByRole("heading", { name: "मूल स्रोत" })).toBeDefined();
});

import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import {
  LESSON_THEMES,
  LessonBackdrop,
  ListeningAtmosphere,
  themeForLesson,
} from "./LessonBackdrop";
import { FORBIDDEN_IN_NO_AUDIO } from "../test-guard";

const ALL_SLUGS = [
  "ship-of-theseus",
  "stoic-control",
  "karma-and-duty",
  "platos-cave",
  "golden-mean",
  "middle-way",
  "rope-and-snake",
  "wu-wei",
  "ubuntu-bond",
  "universal-rule",
  "greatest-good",
  "existential-choice",
  "socrates-question",
  "confucius-ritual",
  "buddha-impermanence",
  "shankara-nonduality",
  "descartes-doubt",
  "simone-de-beauvoir",
  "atheism-naturalism",
  "theism-sacred-order",
  "nietzsche-overcoming",
  "locke-social-contract",
  "hume-cause-and-habit",
  "diogenes-cynicism",
  "epicurus-garden",
  "skepticism-epoche",
  "agnosticism-humility",
  "secular-humanism",
  "pantheism-nature",
  "charvaka-empiricism",
  "deism-clockwork",
  "pragmatism-action",
  "rationalism-geometry",
  "phenomenology-lived",
  "nagarjuna-emptiness",
  "mahavira-anekantavada",
  "ibn-sina-floating",
  "zhuangzi-butterfly",
  "rawls-veil",
  "zera-yacob-reason",
];

test("every shipped philosophy slug maps to a unique shader mode and backdrop id", () => {
  const ids = new Set<string>();
  const modes = new Set<number>();
  for (const slug of ALL_SLUGS) {
    const theme = themeForLesson(slug);
    expect(LESSON_THEMES[slug]).toBe(theme);
    ids.add(theme.id);
    modes.add(theme.mode);
  }
  expect(ids.size).toBe(40);
  expect(modes.size).toBe(40);
});

test("LessonBackdrop renders an aria-hidden decorative canvas without forbidden no-audio elements", () => {
  const { container } = render(<LessonBackdrop slug="platos-cave" />);
  const root = container.querySelector(".lesson-backdrop");
  expect(root?.getAttribute("aria-hidden")).toBe("true");
  expect(root?.getAttribute("data-backdrop")).toBe("cavern-beams");
  expect(root?.getAttribute("data-backdrop-mode")).toBe("3");
  expect(root?.querySelector("canvas.lesson-backdrop__canvas")).not.toBeNull();
  expect(container.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

test("ListeningAtmosphere renders unique lesson mood with zero canvas elements", () => {
  const { container } = render(<ListeningAtmosphere slug="wu-wei" playing />);
  const root = container.querySelector(".lesson-backdrop--listening");
  expect(root?.getAttribute("aria-hidden")).toBe("true");
  expect(root?.getAttribute("data-backdrop")).toBe("river-silk");
  expect(container.querySelector("canvas")).toBeNull();
  expect(container.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { LessonHeader } from "./LessonHeader";

const LESSON = {
  slug: "the-ship",
  title: "The Ship of Theseus",
  one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
  everyday_analogy: "You replace your phone's screen, then its battery, then its back cover.",
  language: "en",
  requested_language: "en",
};

const ADDRESS = { module: "the-ship", mode: "no_audio", lang: "en" } as const;

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test("shows the lesson's title, hook and everyday analogy", async () => {
  const fetchMock = vi.fn(async (_url: string) => answer(LESSON));
  vi.stubGlobal("fetch", fetchMock);

  render(<LessonHeader address={ADDRESS} />);

  expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Loading lesson");
  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("The Ship of Theseus");
  expect(screen.getByText(LESSON.one_line_hook).tagName).toBe("P");
  expect(screen.getByText(LESSON.everyday_analogy).tagName).toBe("P");
  expect(fetchMock.mock.calls[0][0]).toBe("/api/module?slug=the-ship&mode=no_audio&lang=en");
});

test("links back to the lesson list, keeping the mode", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer(LESSON)));

  render(<LessonHeader address={ADDRESS} />);

  const back = await screen.findByRole("link", { name: "All lessons" });
  expect(back.getAttribute("href")).toBe("/?mode=no_audio");
});

test("a lesson that does not exist says so and points to the list", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer({ detail: "no module with slug 'x'" }, 404)));

  render(<LessonHeader address={ADDRESS} />);

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("This lesson does not exist.");
  expect(alert.textContent).not.toContain("no module");
  expect(screen.getByRole("link", { name: "See all lessons" }).getAttribute("href")).toBe(
    "/?mode=no_audio",
  );
});

test("a failed load can be tried again", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(answer({ detail: "server text" }, 500))
    .mockResolvedValueOnce(answer(LESSON));
  vi.stubGlobal("fetch", fetchMock);

  render(<LessonHeader address={ADDRESS} />);

  expect((await screen.findByRole("alert")).textContent).toContain("The lesson did not load.");

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  await screen.findByRole("heading", { level: 1 });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

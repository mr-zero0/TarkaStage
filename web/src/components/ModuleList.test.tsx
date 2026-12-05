import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { ModuleList } from "./ModuleList";

const LIST = [
  {
    id: "ship-of-theseus",
    slug: "the-ship",
    category: "thought",
    tradition: "Greek",
    title: "The Ship of Theseus",
    one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
    language: "en",
  },
];

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test("shows a loading state, then each lesson as a link to its page", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer(LIST)));

  render(<ModuleList address={{ module: null, scene: null, mode: "no_audio", lang: "en" }} />);

  expect(screen.getByRole("status").getAttribute("aria-label")).toBe("Loading lessons");
  const link = await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(link.getAttribute("href")).toBe("/?module=the-ship&mode=no_audio");
  expect(link.textContent).toContain("If every part of a thing is replaced");
});

test("asks for the list in the address's language", async () => {
  const fetchMock = vi.fn(async (_url: string) => answer(LIST));
  vi.stubGlobal("fetch", fetchMock);

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "hi" }} />);

  await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/modules?lang=hi");
});

test("each lesson is marked with the language its text is written in", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer([{ ...LIST[0], language: "hi" }])));

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "hi" }} />);

  const link = await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(link.closest("[lang]")?.getAttribute("lang")).toBe("hi");
  expect(screen.queryByRole("note")).toBeNull();
});

test("says so in one line when lessons are shown in English for another language", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer(LIST)));

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "ta" }} />);
  await screen.findByRole("link", { name: /The Ship of Theseus/ });

  expect(screen.getByRole("note").textContent).toBe(
    "Lessons that are not in Tamil yet are shown in English.",
  );
});

test("says so when there are no lessons", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer([])));

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />);

  expect((await screen.findByText("No lessons here yet.")).tagName).toBe("P");
});

test("a failed load can be tried again", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(answer({ detail: "server text" }, 500))
    .mockResolvedValueOnce(answer(LIST));
  vi.stubGlobal("fetch", fetchMock);

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />);

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("The lessons did not load.");
  expect(alert.textContent).not.toContain("server text");

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));

  await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

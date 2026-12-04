import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { App } from "./App";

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

const LESSON = {
  slug: "the-ship",
  title: "The Ship of Theseus",
  one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
  everyday_analogy: "You replace your phone's screen, then its battery, then its back cover.",
  language: "en",
  requested_language: "en",
};

function serve() {
  const fetchMock = vi.fn(async (url: string) =>
    new Response(JSON.stringify(url.startsWith("/api/modules") ? LIST : LESSON)),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

test("the bare address shows the lesson list", async () => {
  serve();
  window.history.replaceState(null, "", "/");

  render(<App />);

  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Philosophy");
  await screen.findByRole("link", { name: /The Ship of Theseus/ });
});

test("an address that names a lesson shows that lesson", async () => {
  const fetchMock = serve();
  window.history.replaceState(null, "", "/?module=the-ship&mode=no_audio");

  render(<App />);

  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("The Ship of Theseus");
  expect(fetchMock.mock.calls[0][0]).toBe("/api/module?slug=the-ship&mode=no_audio&lang=en");
});

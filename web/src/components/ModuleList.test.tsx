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

test("localizes the list fallback language-note notice in Hindi when some lessons stay English", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer(LIST)));

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "hi" }} />);
  await screen.findByRole("link", { name: /The Ship of Theseus/ });

  const note = screen.getByRole("note");
  expect(note.getAttribute("lang")).toBe("hi");
  expect(note.textContent).toBe(
    "जो पाठ अभी हिन्दी में उपलब्ध नहीं हैं, वे अंग्रेज़ी में दिखाए गए हैं।",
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

test("filters lessons by tradition when multiple traditions are present", async () => {
  const mixed = [
    ...LIST,
    {
      id: "karma-and-duty",
      slug: "karma-and-duty",
      category: "thought",
      tradition: "Indian",
      title: "Karma and Duty",
      one_line_hook: "Do your work with care. Hold the result lightly.",
      language: "en",
    },
  ];
  vi.stubGlobal("fetch", vi.fn(async () => answer(mixed)));

  render(<ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />);

  await screen.findByRole("link", { name: /Karma and Duty/ });
  fireEvent.click(screen.getByRole("tab", { name: "Indian" }));

  expect(screen.queryByRole("link", { name: /The Ship of Theseus/ })).toBeNull();
  expect(screen.getByRole("link", { name: /Karma and Duty/ })).toBeDefined();

  fireEvent.click(screen.getByRole("tab", { name: "All" }));
  expect(screen.getByRole("link", { name: /The Ship of Theseus/ })).toBeDefined();
});

test("each philosophy tile displays a decorative tradition glyph", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer(LIST)));

  const { container } = render(
    <ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  await screen.findByRole("link", { name: /The Ship of Theseus/ });
  const glyph = container.querySelector(".lesson-card svg");
  expect(glyph).not.toBeNull();
  expect(glyph?.getAttribute("aria-hidden")).toBe("true");
});

test("renders 3D AlbumRail and spotlight dock without a Card Grid toggle", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => answer(LIST)));

  const { container } = render(
    <ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  await screen.findByRole("link", { name: /The Ship of Theseus/ });
  expect(container.querySelector(".album-rail.philosophy-carousel")).not.toBeNull();
  expect(container.querySelector(".circular-carousel")).toBeNull();
  expect(container.querySelector(".carousel-stage-art svg")).not.toBeNull();
  expect(container.querySelector(".carousel-stage-art")?.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelector(".carousel-dock")).not.toBeNull();
  expect(screen.queryByRole("button", { name: "Card Grid" })).toBeNull();
  expect(container.querySelector(".view-switch")).toBeNull();
});

test("combines Philosophies and Philosophers behind a smooth toggle showing only the active carousel", async () => {
  const withPhilosophers = [
    ...LIST,
    {
      id: "socrates-question",
      slug: "socrates-question",
      category: "philosopher",
      tradition: "Greek",
      title: "Socrates' Honest Question",
      one_line_hook: "Wisdom begins with testing what everyone takes for granted.",
      language: "en",
    },
    {
      id: "universal-rule",
      slug: "universal-rule",
      category: "philosopher",
      tradition: "Modern",
      title: "Kant's Moral Test",
      one_line_hook: "Act only on rules you could wish became a universal law.",
      language: "en",
    },
  ];
  vi.stubGlobal("fetch", vi.fn(async () => answer(withPhilosophers)));

  const { container } = render(
    <ModuleList address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  const philosophiesTab = await screen.findByRole("tab", { name: /Philosophies/ });
  const philosophersTab = screen.getByRole("tab", { name: /Philosophers/ });
  expect(philosophiesTab.getAttribute("aria-selected")).toBe("true");
  expect(philosophersTab.getAttribute("aria-selected")).toBe("false");
  expect(container.querySelectorAll(".carousel-stage-shell")).toHaveLength(1);
  expect(container.querySelectorAll("ul[aria-label='Philosophies index'] li")).toHaveLength(3);
  expect(container.querySelector("ul[aria-label='Philosophers index']")).toBeNull();

  // Switch cleanly to Philosophers: only the Philosophers carousel & index appear.
  fireEvent.click(philosophersTab);
  expect(philosophersTab.getAttribute("aria-selected")).toBe("true");
  expect(philosophiesTab.getAttribute("aria-selected")).toBe("false");
  expect(container.querySelectorAll(".carousel-stage-shell")).toHaveLength(1);
  expect(container.querySelector("ul[aria-label='Philosophies index']")).toBeNull();
  expect(container.querySelectorAll("ul[aria-label='Philosophers index'] li")).toHaveLength(2);
  expect(container.querySelector(".carousel-dock-title")?.textContent).toBeTruthy();
  expect(container.querySelector(".carousel-dock-hook")?.textContent).toBeTruthy();
  expect(screen.getByRole("button", { name: "Previous philosopher" })).toBeDefined();
  expect(screen.getByRole("button", { name: "Next philosopher" })).toBeDefined();

  // Switching back to Philosophies restores the full list cleanly.
  fireEvent.click(philosophiesTab);
  expect(container.querySelectorAll("ul[aria-label='Philosophies index'] li")).toHaveLength(3);
  expect(container.querySelector("ul[aria-label='Philosophers index']")).toBeNull();
});

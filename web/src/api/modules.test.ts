import { expect, test, vi } from "vitest";

import { ApiError, getLanguages, getModule, getModules } from "./modules";

function answerWith(body: unknown, status = 200) {
  const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

test("asks for the lesson list in the given language and returns camelCase items", async () => {
  const fetchMock = answerWith([
    {
      id: "ship-of-theseus",
      slug: "ship-of-theseus",
      category: "thought",
      tradition: "Greek",
      title: "The Ship of Theseus",
      one_line_hook: "If every part of a thing is replaced, is it still the same thing?",
      language: "en",
    },
  ]);

  const lessons = await getModules("hi");

  expect(fetchMock.mock.calls[0][0]).toBe("/api/modules?lang=hi");
  expect(lessons[0].oneLineHook).toBe(
    "If every part of a thing is replaced, is it still the same thing?",
  );
});

test("asks for one lesson by slug, mode and language", async () => {
  const fetchMock = answerWith({ title: "The Ship of Theseus", everyday_analogy: "A phone." });

  const lesson = await getModule("ship-of-theseus", "no_audio", "en");

  expect(fetchMock.mock.calls[0][0]).toBe(
    "/api/module?slug=ship-of-theseus&mode=no_audio&lang=en",
  );
  expect(lesson.everydayAnalogy).toBe("A phone.");
});

test("the closing question arrives with each answer's picture, setting names unchanged", async () => {
  answerWith({
    interactive_challenge: {
      kind: "decision",
      prompt: "What fits the Stoic test?",
      options: [
        {
          id: "stay-angry",
          label: "Stay angry at the train",
          feedback: "The delay is not up to you.",
          visual: { kind: "two-piles", params: { sorted: 6, effort_on_mine: 0 } },
        },
      ],
    },
  });

  const lesson = await getModule("stoic-control", "no_audio", "en");

  expect(lesson.interactiveChallenge?.options?.[0].visual?.params).toEqual({
    sorted: 6,
    effort_on_mine: 0,
  });
});

test("asks the server which languages have lessons", async () => {
  const fetchMock = answerWith(["en", "hi"]);

  expect(await getLanguages()).toEqual(["en", "hi"]);
  expect(fetchMock.mock.calls[0][0]).toBe("/api/languages");
});

test("an answer that is not a list of language codes counts as no languages", async () => {
  answerWith({ title: "not a list" });
  expect(await getLanguages()).toEqual([]);

  answerWith(["en", 7, null, "hi"]);
  expect(await getLanguages()).toEqual(["en", "hi"]);
});

test("a refused request fails with the status, not with the server's text", async () => {
  answerWith({ detail: "no module with slug 'x'" }, 404);

  const failure = await getModule("x", "interactive", "en").catch((error: unknown) => error);

  expect(failure).toBeInstanceOf(ApiError);
  expect((failure as ApiError).status).toBe(404);
  expect((failure as ApiError).message).not.toContain("no module");
});

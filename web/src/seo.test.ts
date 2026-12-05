import { expect, test } from "vitest";

import { syncHomeSeo, syncLessonSeo } from "./seo";

test("syncHomeSeo sets site title, canonical URL, and ItemList structured data", () => {
  syncHomeSeo([
    {
      id: "ship-of-theseus",
      slug: "ship-of-theseus",
      category: "thought",
      tradition: "Greek",
      title: "The Ship of Theseus",
      oneLineHook: "Does identity live in parts or story?",
      language: "en",
    },
  ]);

  expect(document.title).toContain("TarkaStage");
  expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toMatch(/\/$/);
  const ld = JSON.parse(document.head.querySelector("#tarkastage-jsonld")?.textContent ?? "{}");
  expect(ld["@type"]).toBe("WebSite");
  expect(ld.mainEntity.itemListElement[0].url).toBe("/lessons/ship-of-theseus");
});

test("syncLessonSeo sets lesson title, description, canonical path, and LearningResource JSON-LD", () => {
  syncLessonSeo({
    slug: "stoic-control",
    tradition: "Greek",
    category: "school",
    title: "Stoic Control",
    oneLineHook: "Focus strength on what obeys your choices.",
    everydayAnalogy: "Like preparing carefully for an exam.",
    language: "en",
    requestedLanguage: "en",
    coreSteps: [],
    sources: [{ work: "Enchiridion", author: "Epictetus", period: "c. 125 CE" }],
  });

  expect(document.title).toBe("Stoic Control — TarkaStage | Greek Philosophy");
  expect(
    document.head.querySelector('meta[name="description"]')?.getAttribute("content"),
  ).toBe("Focus strength on what obeys your choices.");
  expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toMatch(
    /\/lessons\/stoic-control$/,
  );

  const ld = JSON.parse(document.head.querySelector("#tarkastage-jsonld")?.textContent ?? "{}");
  expect(ld["@type"]).toBe("LearningResource");
  expect(ld.citation).toEqual(["Enchiridion, Epictetus, c. 125 CE"]);
});

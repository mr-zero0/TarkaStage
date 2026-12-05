import { expect, test } from "vitest";

import { buildAddress, parseAddress } from "./address";

const LIST = { module: null, scene: null, mode: "interactive", lang: "en" } as const;

test("an empty address means the lesson list, interactive mode, English", () => {
  expect(parseAddress("")).toEqual(LIST);
});

test("reads module, scene, mode and language from the address", () => {
  expect(parseAddress("?module=ship-of-theseus&scene=all-planks&mode=no_audio&lang=hi")).toEqual({
    module: "ship-of-theseus",
    scene: "all-planks",
    mode: "no_audio",
    lang: "hi",
  });
});

test.each([
  ["?mode=silent", LIST],
  ["?lang=EN-us!!", LIST],
  ["?module=../secrets", LIST],
  ["?module=Ship%20Of%20Theseus", LIST],
  ["?scene=all-planks", LIST],
  ["?module=ship-of-theseus&scene=../x", { ...LIST, module: "ship-of-theseus" }],
])("falls back to the default for a value it does not know: %s", (search, expected) => {
  expect(parseAddress(search)).toEqual(expected);
});

test.each([
  [LIST, "/"],
  [{ ...LIST, module: "ship-of-theseus" }, "/?module=ship-of-theseus"],
  [
    { ...LIST, module: "ship-of-theseus", scene: "all-planks" },
    "/?module=ship-of-theseus&scene=all-planks",
  ],
  [
    { module: "ship-of-theseus", scene: null, mode: "no_audio", lang: "hi" },
    "/?module=ship-of-theseus&mode=no_audio&lang=hi",
  ],
  [{ ...LIST, mode: "no_audio" }, "/?mode=no_audio"],
  [{ ...LIST, scene: "all-planks" }, "/"],
] as const)("writes an address that leaves out defaults: %o", (address, expected) => {
  expect(buildAddress(address)).toBe(expected);
});

test("reads clean /lessons/<slug> paths for SEO-friendly direct entry", () => {
  expect(parseAddress("", "/lessons/ship-of-theseus")).toEqual({
    ...LIST,
    module: "ship-of-theseus",
  });
  expect(parseAddress("?mode=no_audio&lang=hi", "/lessons/platos-cave/")).toEqual({
    module: "platos-cave",
    scene: null,
    mode: "no_audio",
    lang: "hi",
  });
});

test("reads the closing question's step from the address", () => {
  expect(parseAddress("?module=ship-of-theseus&step=challenge")).toEqual({
    ...LIST,
    module: "ship-of-theseus",
    challenge: true,
  });
});

test.each([
  ["?step=challenge", LIST],
  ["?module=ship-of-theseus&step=quiz", { ...LIST, module: "ship-of-theseus" }],
  [
    "?module=ship-of-theseus&scene=all-planks&step=challenge",
    { ...LIST, module: "ship-of-theseus", scene: "all-planks" },
  ],
])("ignores a step the reader cannot be at: %s", (search, expected) => {
  expect(parseAddress(search)).toEqual(expected);
});

test("the closing question is written as a step, so no scene's name can be mistaken for it", () => {
  const atQuestion = { ...LIST, module: "ship-of-theseus", challenge: true };

  expect(buildAddress(atQuestion)).toBe("/?module=ship-of-theseus&step=challenge");
  expect(parseAddress(buildAddress(atQuestion).slice(1))).toEqual(atQuestion);
  expect(parseAddress("?module=ship-of-theseus&scene=challenge")).toEqual({
    ...LIST,
    module: "ship-of-theseus",
    scene: "challenge",
  });
});

test("an address it writes reads back as the same thing", () => {
  const address = {
    module: "stoic-control",
    scene: "the-test",
    mode: "audio_only",
    lang: "ta",
  } as const;

  expect(parseAddress(buildAddress(address).slice(1))).toEqual(address);
});

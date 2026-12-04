import { expect, test } from "vitest";

import { buildAddress, parseAddress } from "./address";

test("an empty address means the lesson list, interactive mode, English", () => {
  expect(parseAddress("")).toEqual({ module: null, mode: "interactive", lang: "en" });
});

test("reads module, mode and language from the address", () => {
  expect(parseAddress("?module=ship-of-theseus&mode=no_audio&lang=hi")).toEqual({
    module: "ship-of-theseus",
    mode: "no_audio",
    lang: "hi",
  });
});

test.each([
  ["?mode=silent", { module: null, mode: "interactive", lang: "en" }],
  ["?lang=EN-us!!", { module: null, mode: "interactive", lang: "en" }],
  ["?module=../secrets", { module: null, mode: "interactive", lang: "en" }],
  ["?module=Ship%20Of%20Theseus", { module: null, mode: "interactive", lang: "en" }],
])("falls back to the default for a value it does not know: %s", (search, expected) => {
  expect(parseAddress(search)).toEqual(expected);
});

test.each([
  [{ module: null, mode: "interactive", lang: "en" }, "/"],
  [{ module: "ship-of-theseus", mode: "interactive", lang: "en" }, "/?module=ship-of-theseus"],
  [{ module: "ship-of-theseus", mode: "no_audio", lang: "hi" }, "/?module=ship-of-theseus&mode=no_audio&lang=hi"],
  [{ module: null, mode: "no_audio", lang: "en" }, "/?mode=no_audio"],
] as const)("writes an address that leaves out defaults: %o", (address, expected) => {
  expect(buildAddress(address)).toBe(expected);
});

test("an address it writes reads back as the same thing", () => {
  const address = { module: "stoic-control", mode: "audio_only", lang: "ta" } as const;

  expect(parseAddress(buildAddress(address).slice(1))).toEqual(address);
});

import { afterEach, expect, test, vi } from "vitest";

import { createSoundscape } from "./soundscape";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("does not instantiate AudioContext until playCue is called, and closes cleanly on stopAll", () => {
  const close = vi.fn(async () => {});
  const start = vi.fn();
  const stop = vi.fn();
  const connect = vi.fn();
  const constructed = vi.fn();

  class FakeAudioContext {
    state = "running";
    currentTime = 0;
    destination = {};
    constructor() {
      constructed();
    }
    createOscillator() {
      return {
        type: "sine",
        frequency: { setValueAtTime: vi.fn() },
        connect,
        start,
        stop,
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect,
      };
    }
    resume = vi.fn(async () => {});
    close = close;
  }

  vi.stubGlobal("AudioContext", FakeAudioContext);

  const scape = createSoundscape();
  expect(constructed).not.toHaveBeenCalled();

  scape.playCue("pick");
  expect(constructed).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(2);
  expect(stop).toHaveBeenCalledTimes(2);

  scape.stopAll();
  expect(close).toHaveBeenCalledTimes(1);
});

test("fails safely without throwing when AudioContext is unavailable", () => {
  vi.stubGlobal("AudioContext", undefined);
  const scape = createSoundscape();

  expect(() => {
    scape.playCue("step");
    scape.stopAll();
  }).not.toThrow();
});

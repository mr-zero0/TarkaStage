import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { startEngine } from "./engine";
import * as rendererModule from "./renderer";
import { sceneFor } from "./scenes";

const shipScene = sceneFor("ship")!;
const initialFrame = shipScene.target({ new_planks: 0 }, null);
const updatedFrame = shipScene.target({ new_planks: 18 }, null);

function fakeRenderer() {
  return {
    kind: "webgl" as const,
    resize: vi.fn(),
    draw: vi.fn(),
    dispose: vi.fn(),
  };
}

let rafQueue: FrameRequestCallback[] = [];

beforeEach(() => {
  rafQueue = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    rafQueue.push(callback);
    return rafQueue.length;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function flushFrame(now: number) {
  const next = rafQueue.shift();
  next?.(now);
}

test("pauses drawing on webglcontextlost and recreates the renderer on restore", () => {
  const first = fakeRenderer();
  const second = fakeRenderer();
  const createSpy = vi
    .spyOn(rendererModule, "createRenderer")
    .mockReturnValueOnce(first)
    .mockReturnValueOnce(second);

  const canvas = document.createElement("canvas");
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue({
    width: 600,
    height: 400,
    top: 0,
    left: 0,
    bottom: 400,
    right: 600,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });

  const onFrame = vi.fn();
  const engine = startEngine(canvas, shipScene, initialFrame, onFrame);

  expect(first.resize).toHaveBeenCalledTimes(1);
  flushFrame(16);
  expect(first.draw).toHaveBeenCalledTimes(1);

  const lostEvent = new Event("webglcontextlost", { cancelable: true });
  canvas.dispatchEvent(lostEvent);
  expect(lostEvent.defaultPrevented).toBe(true);

  const drawCountBeforeRestore = first.draw.mock.calls.length;
  engine.moveTo(updatedFrame, true);
  // While context is lost, no frames should be scheduled or drawn onto the old renderer.
  flushFrame(32);
  expect(first.draw).toHaveBeenCalledTimes(drawCountBeforeRestore);

  canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(createSpy).toHaveBeenCalledTimes(2);
  expect(first.dispose).toHaveBeenCalledTimes(1);
  expect(second.resize).toHaveBeenCalledTimes(1);

  flushFrame(48);
  expect(second.draw).toHaveBeenCalledTimes(1);
  expect(second.draw.mock.calls[0]?.[0]).not.toBeNull();
  expect(onFrame).toHaveBeenCalled();

  engine.stop();
  expect(second.dispose).toHaveBeenCalledTimes(1);
});

test("stop unregisters context recovery listeners", () => {
  const renderer = fakeRenderer();
  const createSpy = vi.spyOn(rendererModule, "createRenderer").mockReturnValue(renderer);
  const canvas = document.createElement("canvas");
  const engine = startEngine(canvas, shipScene, initialFrame, () => {});

  engine.stop();
  canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(createSpy).toHaveBeenCalledTimes(1);
});

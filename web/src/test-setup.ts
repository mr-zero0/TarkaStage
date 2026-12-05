import { cleanup } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { afterEach, vi } from "vitest";

// The card's words jump straight to their final look in tests. happy-dom rejects a cancelled
// animation's `finished` promise without marking it handled, which browsers do, so a card
// removed in mid-animation ended the run with unhandled errors.
MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

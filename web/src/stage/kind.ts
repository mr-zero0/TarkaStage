import type { StageFrame } from "./motion";
import type { PuppetList } from "./puppet";

/** The fixed look of one kind of scene on the stage. */
export interface StageLook {
  /** What lies along the bottom of the screen. */
  ground: "water" | "earth" | "none";
  /** How much the hand-held puppets sway, 0 to 1. */
  sway: number;
  /** The world point the puppets sway about. */
  pivot: readonly [number, number];
  /** Colour of the light that passes through dyed leather. */
  dye: readonly [number, number, number];
}

export interface ReadoutFormat {
  numbers: Intl.NumberFormat;
  percent: Intl.NumberFormat;
  /** The slider's largest value. */
  max: number;
}

/** One kind of scene: how its settings become a picture. */
export interface SceneKind<F extends StageFrame> {
  look: StageLook;
  /** Where the picture should be for a scene's settings; null means the lesson's opening. */
  target(params: Record<string, unknown> | null, slider: number | null): F;
  puppets(frame: F): PuppetList;
  transitionMs(from: F, to: F): number;
  /** The text shown beside the slider. */
  readout(frame: F, format: ReadoutFormat): string;
}

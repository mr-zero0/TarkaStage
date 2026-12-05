import { BAMBOO } from "./bamboo";
import { BOULDER } from "./boulder";
import { BRIDGE } from "./bridge";
import { CAVE } from "./cave";
import type { SceneKind } from "./kind";
import type { StageFrame } from "./motion";
import { PILES } from "./piles";
import { ROPE } from "./rope";
import { SCALE } from "./scale";
import { SHIP } from "./ship";
import { SITAR } from "./sitar";
import { TRACKS } from "./tracks";
import { TREE } from "./tree";
import { UBUNTU } from "./ubuntu";

/** A scene kind with its own frame type forgotten, so every kind fits one table. */
export type AnyScene = SceneKind<StageFrame>;

// Safe because a kind is only ever handed frames it produced itself.
const forgetFrame = <F extends StageFrame>(kind: SceneKind<F>): AnyScene =>
  kind as unknown as AnyScene;

const SCENES: Readonly<Record<string, AnyScene>> = {
  ship: forgetFrame(SHIP),
  "two-piles": forgetFrame(PILES),
  "seed-tree": forgetFrame(TREE),
  cave: forgetFrame(CAVE),
  "balance-scale": forgetFrame(SCALE),
  "sitar-string": forgetFrame(SITAR),
  "rope-snake": forgetFrame(ROPE),
  "river-bamboo": forgetFrame(BAMBOO),
  "shared-flame": forgetFrame(UBUNTU),
  "town-bridge": forgetFrame(BRIDGE),
  "split-track": forgetFrame(TRACKS),
  "mountain-boulder": forgetFrame(BOULDER),
};

/** The stage's drawing rules for a visual kind, or undefined when that kind is not built. */
export function sceneFor(kind: string | undefined): AnyScene | undefined {
  return kind !== undefined && Object.hasOwn(SCENES, kind) ? SCENES[kind] : undefined;
}

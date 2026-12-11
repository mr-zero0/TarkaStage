import { BAMBOO } from "./bamboo";
import { BILLIARD_HABIT } from "./billiardHabit";
import { BLUEPRINT_BRIDGE } from "./blueprintBridge";
import { BOULDER } from "./boulder";
import { BRIDGE } from "./bridge";
import { BUTTERFLY_DREAM } from "./butterflyDream";
import { CAVE } from "./cave";
import { CIVIC_CHARTER } from "./civicCharter";
import { CLOCKWORK_ORRERY } from "./clockworkOrrery";
import { CLOUD_HORIZON } from "./cloudHorizon";
import { COMPASS_BRIDGE } from "./compassBridge";
import { COSMIC_WEAVE } from "./cosmicWeave";
import { COSMOS_LENS } from "./cosmosLens";
import { COURTYARD_CHIMES } from "./courtyardChimes";
import { DAWN_SUMMIT } from "./dawnSummit";
import { DAYLIGHT_LANTERN } from "./daylightLantern";
import { EUCLID_PRISM } from "./euclidPrism";
import { FACET_PRISM } from "./facetPrism";
import { FIRST_SPARK } from "./firstSpark";
import { FLOATING_SEEKER } from "./floatingSeeker";
import { FOCUSED_APERTURE } from "./focusedAperture";
import { HATATA_LAMP } from "./hatataLamp";
import { HORIZON_POISE } from "./horizonPoise";
import { INDRAS_NET } from "./indrasNet";
import { JAZZ_STAGE } from "./jazzStage";
import type { SceneKind } from "./kind";
import { LANTERN_LAYERS } from "./lanternLayers";
import { MIRROR_DOUBT } from "./mirrorDoubt";
import type { StageFrame } from "./motion";
import { OCEAN_WAVES } from "./oceanWaves";
import { PILES } from "./piles";
import { QUIET_GARDEN } from "./quietGarden";
import { RIVER_PETALS } from "./riverPetals";
import { ROPE } from "./rope";
import { SCALE } from "./scale";
import { SENSORY_TORCH } from "./sensoryTorch";
import { SHIP } from "./ship";
import { SITAR } from "./sitar";
import { TRACKS } from "./tracks";
import { TREE } from "./tree";
import { UBUNTU } from "./ubuntu";
import { VEIL_RULES } from "./veilRules";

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
  "lantern-layers": forgetFrame(LANTERN_LAYERS),
  "courtyard-chimes": forgetFrame(COURTYARD_CHIMES),
  "river-petals": forgetFrame(RIVER_PETALS),
  "ocean-waves": forgetFrame(OCEAN_WAVES),
  "mirror-doubt": forgetFrame(MIRROR_DOUBT),
  "jazz-stage": forgetFrame(JAZZ_STAGE),
  "cosmos-lens": forgetFrame(COSMOS_LENS),
  "first-spark": forgetFrame(FIRST_SPARK),
  "dawn-summit": forgetFrame(DAWN_SUMMIT),
  "civic-charter": forgetFrame(CIVIC_CHARTER),
  "billiard-habit": forgetFrame(BILLIARD_HABIT),
  "daylight-lantern": forgetFrame(DAYLIGHT_LANTERN),
  "quiet-garden": forgetFrame(QUIET_GARDEN),
  "horizon-poise": forgetFrame(HORIZON_POISE),
  "cloud-horizon": forgetFrame(CLOUD_HORIZON),
  "compass-bridge": forgetFrame(COMPASS_BRIDGE),
  "cosmic-weave": forgetFrame(COSMIC_WEAVE),
  "sensory-torch": forgetFrame(SENSORY_TORCH),
  "clockwork-orrery": forgetFrame(CLOCKWORK_ORRERY),
  "blueprint-bridge": forgetFrame(BLUEPRINT_BRIDGE),
  "euclid-prism": forgetFrame(EUCLID_PRISM),
  "focused-aperture": forgetFrame(FOCUSED_APERTURE),
  "indras-net": forgetFrame(INDRAS_NET),
  "facet-prism": forgetFrame(FACET_PRISM),
  "floating-seeker": forgetFrame(FLOATING_SEEKER),
  "butterfly-dream": forgetFrame(BUTTERFLY_DREAM),
  "veil-rules": forgetFrame(VEIL_RULES),
  "hatata-lamp": forgetFrame(HATATA_LAMP),
};

/** The stage's drawing rules for a visual kind, or undefined when that kind is not built. */
export function sceneFor(kind: string | undefined): AnyScene | undefined {
  return kind !== undefined && Object.hasOwn(SCENES, kind) ? SCENES[kind] : undefined;
}

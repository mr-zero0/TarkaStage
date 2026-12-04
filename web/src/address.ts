export type Mode = "interactive" | "audio_only" | "no_audio";

export interface Address {
  module: string | null;
  /** The scene shown inside a lesson; null means the lesson's opening. */
  scene: string | null;
  mode: Mode;
  lang: string;
}

const MODES: readonly Mode[] = ["interactive", "audio_only", "no_audio"];
const DEFAULT_MODE: Mode = "interactive";
const DEFAULT_LANG = "en";
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LANGUAGE_CODE = /^[a-z]{2,3}$/;

const slugOrNull = (value: string | null): string | null =>
  value !== null && SLUG.test(value) ? value : null;

export function parseAddress(search: string): Address {
  const params = new URLSearchParams(search);
  const module = slugOrNull(params.get("module"));
  const mode = params.get("mode");
  const lang = params.get("lang");
  return {
    module,
    scene: module !== null ? slugOrNull(params.get("scene")) : null,
    mode: MODES.find((known) => known === mode) ?? DEFAULT_MODE,
    lang: lang !== null && LANGUAGE_CODE.test(lang) ? lang : DEFAULT_LANG,
  };
}

export function buildAddress(address: Address): string {
  const params = new URLSearchParams();
  if (address.module !== null) {
    params.set("module", address.module);
    if (address.scene !== null) {
      params.set("scene", address.scene);
    }
  }
  if (address.mode !== DEFAULT_MODE) {
    params.set("mode", address.mode);
  }
  if (address.lang !== DEFAULT_LANG) {
    params.set("lang", address.lang);
  }
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

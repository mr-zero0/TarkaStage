import type { Mode } from "../address";
import { keysToCamel } from "../utils/caseConvert";

export interface ModuleSummary {
  id: string;
  slug: string;
  category: string;
  tradition: string;
  title: string;
  oneLineHook: string;
  language: string;
}

export interface SceneParameter {
  name: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

/** A picture for the stage: which kind of scene, and that kind's own settings. */
export interface Visual {
  kind: string;
  params: Record<string, number | string | boolean>;
}

export interface AudioCue {
  text: string;
  start: number;
  end: number;
}

export interface Scene {
  id: string;
  text: string;
  visual: Visual;
  parameter?: SceneParameter;
  /** Where this part's sound is fetched from. Left out when the mode or the content has none. */
  audio?: string;
  /** Exact phrase timing cues synced to the audio file. Left out in no_audio mode. */
  cues?: AudioCue[];
}

export interface Answer {
  id: string;
  label: string;
  feedback: string;
  /** What the stage shows for this answer. Left out, the question's picture stays. */
  visual?: Visual;
}

/** The question that closes a lesson. Only the decision kind has answers to pick. */
export interface Challenge {
  kind: string;
  prompt: string;
  /** What the stage shows while the question is asked. Left out, the last scene's stays. */
  visual?: Visual;
  options?: Answer[];
}

/** What the reader's mode allows, as the server decided it. The page never decides this itself. */
export interface Allows {
  visuals: boolean;
  audio: boolean;
  captions: boolean;
}

export interface SourceCitation {
  work: string;
  author?: string;
  period?: string;
  note?: string;
}

export interface TimelineEntry {
  period: string;
  event: string;
}

export interface Lesson {
  slug: string;
  category?: string;
  tradition?: string;
  title: string;
  oneLineHook: string;
  everydayAnalogy: string;
  /** The language the lesson's text is in; English when the requested one has no text yet. */
  language: string;
  requestedLanguage: string;
  allows?: Allows;
  coreSteps: Scene[];
  interactiveChallenge?: Challenge;
  sources?: SourceCitation[];
  timeline?: TimelineEntry[];
  deeperNotes?: string;
}

// Carries the status only: the page writes its own message and never shows the server's text.
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`request failed with status ${status}`);
  }
}

async function getJson<T>(
  path: string,
  query: Record<string, string>,
  signal?: AbortSignal,
): Promise<T> {
  const search = new URLSearchParams(query).toString();
  const response = await fetch(search ? `${path}?${search}` : path, { signal });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return keysToCamel<T>(await response.json());
}

/** The languages a reader can choose. Anything that is not a list of codes counts as none. */
export async function getLanguages(signal?: AbortSignal): Promise<string[]> {
  const answer = await getJson<unknown>("/api/languages", {}, signal);
  return Array.isArray(answer)
    ? answer.filter((code): code is string => typeof code === "string")
    : [];
}

export function getModules(lang: string, signal?: AbortSignal): Promise<ModuleSummary[]> {
  return getJson<ModuleSummary[]>("/api/modules", { lang }, signal);
}

export function getModule(
  slug: string,
  mode: Mode,
  lang: string,
  signal?: AbortSignal,
): Promise<Lesson> {
  return getJson<Lesson>("/api/module", { slug, mode, lang }, signal);
}

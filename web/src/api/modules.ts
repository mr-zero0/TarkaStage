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

export interface Scene {
  id: string;
  text: string;
  visual: { kind: string; params: Record<string, number | string | boolean> };
  parameter?: SceneParameter;
}

export interface Lesson {
  slug: string;
  title: string;
  oneLineHook: string;
  everydayAnalogy: string;
  language: string;
  requestedLanguage: string;
  coreSteps: Scene[];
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
  const response = await fetch(`${path}?${new URLSearchParams(query)}`, { signal });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return keysToCamel<T>(await response.json());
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

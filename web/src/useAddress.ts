import { useMemo, useSyncExternalStore } from "react";

import { type Address, parseAddress } from "./address";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

const currentSearch = (): string => window.location.search;

/** Moves to another address of this page without loading the page again. */
export function navigate(href: string): void {
  window.history.pushState(null, "", href);
  // pushState tells nobody. The browser's Back and Forward fire popstate, so this does too,
  // and one listener covers both.
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** The address the page is at, kept current as the reader moves around. */
export function useAddress(): Address {
  const search = useSyncExternalStore(subscribe, currentSearch);
  return useMemo(() => parseAddress(search), [search]);
}

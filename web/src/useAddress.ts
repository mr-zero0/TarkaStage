import { useMemo, useSyncExternalStore } from "react";

import { type Address, parseAddress } from "./address";

// True from the moment the reader moves to another page without a reload, until that page
// has had its chance to take the keyboard focus.
let arrived = false;

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

const currentLocation = (): string => `${window.location.pathname}${window.location.search}`;

/**
 * Moves to another address of this page without loading the page again. With `replace` the
 * new address takes the old one's place in the browser's history: for a change of setting,
 * which Back should not step through.
 */
export function navigate(href: string, { replace = false } = {}): void {
  if (replace) {
    window.history.replaceState(null, "", href);
  } else {
    window.history.pushState(null, "", href);
  }
  // Neither call tells anybody. The browser's Back and Forward fire popstate, so this does too,
  // and one listener covers both.
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** The address the browser is at this instant, including a step the lesson wrote in place. */
export const liveAddress = (): Address =>
  parseAddress(window.location.search, window.location.pathname);

/** True once after each move between pages; the page that asks first takes it. */
export function takeArrival(): boolean {
  const was = arrived;
  arrived = false;
  return was;
}

window.addEventListener("popstate", () => {
  arrived = true;
});

/** The address the page is at, kept current as the reader moves around. */
export function useAddress(): Address {
  const locationKey = useSyncExternalStore(subscribe, currentLocation);
  return useMemo(() => {
    const queryIndex = locationKey.indexOf("?");
    const pathname = queryIndex >= 0 ? locationKey.slice(0, queryIndex) : locationKey;
    const search = queryIndex >= 0 ? locationKey.slice(queryIndex) : "";
    return parseAddress(search, pathname);
  }, [locationKey]);
}

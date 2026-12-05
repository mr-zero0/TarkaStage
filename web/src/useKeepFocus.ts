import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

import { takeArrival } from "./useAddress";

/** True when no control holds the keyboard focus: the one that held it has gone. */
function focusIsLost(): boolean {
  const holder = document.activeElement;
  return holder === null || holder === document.body || !holder.isConnected;
}

/**
 * Keeps the keyboard's place when a change takes away the control that held the focus, as
 * when Next disappears at a lesson's last step: the focus moves to `target`, the words the
 * change brought in. A control that is still there keeps the focus.
 */
export function useKeepFocus(target: RefObject<HTMLElement | null>, change: unknown): void {
  const last = useRef(change);
  useEffect(() => {
    if (Object.is(last.current, change)) {
      return;
    }
    last.current = change;
    if (focusIsLost()) {
      target.current?.focus();
    }
  }, [target, change]);
}

/**
 * For a page the reader reached without a reload: once it is ready it takes the focus, so the
 * keyboard and a screen reader start at the new page. A fresh load is left to the browser, and
 * so is a control that still holds the focus, such as a pill that was just used.
 * The focus moves as the page is drawn, not a moment after, so nothing can act in between.
 */
export function useArrivalFocus(target: RefObject<HTMLElement | null>, ready = true): void {
  useLayoutEffect(() => {
    if (ready && takeArrival() && focusIsLost()) {
      target.current?.focus();
    }
  }, [target, ready]);
}

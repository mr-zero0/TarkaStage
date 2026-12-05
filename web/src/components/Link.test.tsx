import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Link } from "./Link";

test("a click with a modifier key is left to the browser, so opening in a new tab still works", () => {
  window.history.replaceState(null, "", "/");
  render(<Link href="/?module=the-ship">The Ship</Link>);
  let handledInPage = true;
  // Read what the link decided, then stop the test browser from following the link itself.
  document.addEventListener(
    "click",
    (event) => {
      handledInPage = event.defaultPrevented;
      event.preventDefault();
    },
    { once: true },
  );

  fireEvent.click(screen.getByRole("link"), { ctrlKey: true });

  expect(handledInPage).toBe(false);
  expect(window.location.search).toBe("");
});

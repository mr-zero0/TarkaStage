import { fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useRef, useState } from "react";
import { beforeEach, expect, test } from "vitest";

import { navigate, takeArrival } from "./useAddress";
import { useArrivalFocus, useKeepFocus } from "./useKeepFocus";

beforeEach(() => {
  // Forget any move between pages that an earlier test made.
  takeArrival();
});

/** A step with a Next button that disappears on the last step, like the lesson's. */
function Steps({ last }: { last: number }) {
  const [step, setStep] = useState(0);
  const words = useRef<HTMLParagraphElement>(null);
  useKeepFocus(words, step);
  return (
    <>
      <p ref={words} tabIndex={-1}>
        step {step}
      </p>
      {step < last ? (
        <button type="button" onClick={() => setStep(step + 1)}>
          Next
        </button>
      ) : null}
    </>
  );
}

function Arrival({ ready = true }: { ready?: boolean }) {
  const main = useRef<HTMLElement>(null);
  useArrivalFocus(main, ready);
  return (
    <main ref={main} tabIndex={-1} aria-label="New page">
      <button type="button">Inside</button>
    </main>
  );
}

test("when a change removes the control that held the focus, the focus moves to the new words", () => {
  render(<Steps last={1} />);
  const next = screen.getByRole("button", { name: "Next" });
  next.focus();

  fireEvent.click(next);

  expect(document.activeElement).toBe(screen.getByText("step 1"));
});

test("when the control that held the focus is still there, the focus stays on it", () => {
  render(<Steps last={2} />);
  const next = screen.getByRole("button", { name: "Next" });
  next.focus();

  fireEvent.click(next);

  expect(document.activeElement).toBe(next);
});

test("nothing takes the focus when the page first appears", () => {
  render(<Steps last={1} />);

  expect(document.activeElement).toBe(document.body);
});

test("a page reached without a reload takes the focus, once", () => {
  navigate("/?module=the-ship");
  const first = render(<Arrival />);
  expect(document.activeElement).toBe(screen.getByRole("main", { name: "New page" }));

  first.unmount();
  render(<Arrival />);
  expect(document.activeElement).toBe(document.body);
});

test("a page that is not ready leaves the arrival for the page that is", () => {
  navigate("/?module=the-ship");
  const page = render(<Arrival ready={false} />);
  expect(document.activeElement).toBe(document.body);

  page.rerender(<Arrival ready />);
  expect(document.activeElement).toBe(screen.getByRole("main", { name: "New page" }));
});

test("a page reached without a reload leaves the focus alone when a control still holds it", () => {
  render(<button type="button">Pill</button>);
  screen.getByRole("button", { name: "Pill" }).focus();
  navigate("/?module=the-ship&mode=no_audio", { replace: true });

  render(<Arrival />);

  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Pill" }));
});

test("a page opened by a fresh load takes no focus", () => {
  render(<Arrival />);

  expect(document.activeElement).toBe(document.body);
});

/** A page whose content arrives a moment after it is asked for, as a lesson's does. */
function Late() {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    void Promise.resolve().then(() => setArrived(true));
  }, []);
  return arrived ? <Arrival /> : <p>Loading</p>;
}

test("a page that arrives late holds the focus at the instant it appears, not a moment after", async () => {
  navigate("/?module=the-ship");
  let holderAtArrival: Element | null | undefined;
  // Looks at the focus in the same instant the page is added, before anything else can run.
  const watcher = new MutationObserver(() => {
    const page = screen.queryByRole("main", { name: "New page" });
    if (page && holderAtArrival === undefined) {
      holderAtArrival = document.activeElement;
    }
  });
  watcher.observe(document.body, { childList: true, subtree: true });

  render(<Late />);
  const page = await screen.findByRole("main", { name: "New page" });
  watcher.disconnect();

  expect(holderAtArrival).toBe(page);
});

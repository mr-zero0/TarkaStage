import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { FORBIDDEN_IN_NO_AUDIO } from "../test-guard";
import { HomeHero } from "./HomeHero";

test("renders the TarkaStage hero, tagline, interactive stage preview, and mode pills", () => {
  window.history.replaceState(null, "", "/");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  const field = container.querySelector(".hero .hero-veil-wrap .antigravity.hero-field");
  expect(field).not.toBeNull();
  expect(screen.getByRole("button", { name: "Explore philosophies" })).toBeDefined();
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.textContent).toBe("TarkaStage");
  expect(heading.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");

  expect(screen.getByText("Philosophy in plain motion.")).toBeDefined();
  expect(screen.getByRole("img", { name: /Plato's Cave/i })).toBeDefined();

  fireEvent.click(screen.getByRole("tab", { name: "Golden Mean" }));
  expect(screen.getByRole("img", { name: /Golden Mean/i })).toBeDefined();

  const slider = screen.getByRole("slider", { name: /Preview control/i });
  fireEvent.change(slider, { target: { value: "80" } });
  expect((slider as HTMLInputElement).value).toBe("80");
});

test("hero holds no forbidden audio or caption elements in no_audio mode", () => {
  window.history.replaceState(null, "", "/?mode=no_audio");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "no_audio", lang: "en" }} />,
  );

  expect(container.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

test("spotlight showcase card responds to pointer events for both mouse and touch", () => {
  window.history.replaceState(null, "", "/");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  const card = container.querySelector(".showcase-card") as HTMLElement;
  card.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON() {} }) as DOMRect;

  fireEvent.pointerEnter(card);
  fireEvent.pointerMove(card, { clientX: 200, clientY: 150 });
  expect(card.style.getPropertyValue("--spot-alpha")).toBe("1");
  expect(card.style.getPropertyValue("--spot-x")).toBe("50%");
  expect(card.style.transform).not.toBe("");
});

test("hero omits extra highlight cards and holds no forbidden no-audio elements", () => {
  window.history.replaceState(null, "", "/?mode=no_audio");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "no_audio", lang: "en" }} />,
  );

  expect(container.querySelector(".hero-pillars")).toBeNull();
  expect(container.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

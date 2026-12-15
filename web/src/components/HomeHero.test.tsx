import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { FORBIDDEN_IN_NO_AUDIO } from "../test-guard";
import { HomeHero } from "./HomeHero";

test("renders the TarkaLens hero, tagline, interactive stage preview, and mode pills", () => {
  window.history.replaceState(null, "", "/");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  const field = container.querySelector(".hero .hero-veil-wrap .antigravity.hero-field");
  expect(field).not.toBeNull();
  expect(container.querySelector(".hero-kicker .shiny-text")).not.toBeNull();
  expect(container.querySelector(".showcase-card .spotlight-card-rim")).not.toBeNull();
  expect(screen.getByRole("button", { name: "Explore philosophies" })).toBeDefined();
  expect(screen.getByRole("button", { name: /Stage below/i })).toBeDefined();
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.textContent).toBe("TarkaLens");
  expect(heading.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");

  expect(screen.getByText("Philosophy Explained Simply")).toBeDefined();
  expect(screen.getByText("See logic in plain motion.")).toBeDefined();
  expect(container.querySelector(".hero-telemetry-bento")).not.toBeNull();
  expect(container.querySelector(".manifesto-band")).not.toBeNull();
  expect(container.querySelector(".monumental-band .monumental-figure")?.textContent).toBe("40");
  expect(container.querySelector(".career-stat-grid")).not.toBeNull();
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

test("spotlight showcase card responds to mouse tilt and ignores touch/range-input drag", () => {
  window.history.replaceState(null, "", "/");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  const card = container.querySelector(".showcase-card") as HTMLElement;
  card.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON() {} }) as DOMRect;

  fireEvent.pointerEnter(card, { pointerType: "mouse" });
  fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 360, clientY: 60 });
  expect(card.style.getPropertyValue("--spot-alpha")).toBe("1");
  expect(card.style.getPropertyValue("--spot-x")).toBe("90%");
  expect(card.style.getPropertyValue("--spot-y")).toBe("20%");
  expect(card.style.transform).not.toBe("");

  fireEvent.pointerCancel(card);
  expect(card.style.getPropertyValue("--spot-alpha")).toBe("0");

  fireEvent.pointerMove(card, { pointerType: "touch", clientX: 100, clientY: 100 });
  expect(card.style.getPropertyValue("--spot-alpha")).toBe("0");
});

test("hero omits extra highlight cards and holds no forbidden no-audio elements", () => {
  window.history.replaceState(null, "", "/?mode=no_audio");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "no_audio", lang: "en" }} />,
  );

  expect(container.querySelector(".hero-pillars")).toBeNull();
  expect(container.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();
});

test("interactive prototypes support shadow veil stepping, sensory simulator tabs, and bilingual depth switching", () => {
  window.history.replaceState(null, "", "/");
  const { container } = render(
    <HomeHero address={{ module: null, scene: null, mode: "interactive", lang: "en" }} />,
  );

  // Draggable shadow veil handle responds to keyboard arrows without breaking stage.
  const veilHandle = screen.getByRole("button", { name: /Drag the shadow veil/i });
  const stageBox = container.querySelector(".showcase-stage") as HTMLElement;
  expect(stageBox.style.height).toBe("66%");
  fireEvent.keyDown(veilHandle, { key: "ArrowUp" });
  expect(stageBox.style.height).toBe("60%");

  // Sensory mode simulator switches cleanly across Interactive, Audio only, and No audio.
  fireEvent.click(screen.getByRole("tab", { name: "No audio" }));
  expect(screen.getByText(/Strict Silent Isolation Active/)).toBeDefined();
  expect(container.querySelector(FORBIDDEN_IN_NO_AUDIO)).toBeNull();

  // Bilingual & Go Deeper clarity prototype toggles Hindi and primary sources.
  fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
  expect(screen.getByText("थीसियस का जहाज़")).toBeDefined();
  fireEvent.click(screen.getByRole("tab", { name: /Go Deeper/i }));
  expect(screen.getByText(/प्लूटार्क/)).toBeDefined();
});

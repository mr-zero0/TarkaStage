import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { CircularCarousel, type CircularCarouselItem } from "./CircularCarousel";

const SAMPLE_ITEMS: CircularCarouselItem[] = [
  {
    src: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>",
    alt: "Plato's Cave shadow scene",
    title: "Plato's Cave",
    subtitle: "Greek · Philosopher",
  },
  {
    src: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>",
    alt: "Wu Wei flowing reeds",
    title: "Wu Wei",
    subtitle: "Chinese · School",
  },
];

test("renders carousel slides, readout metadata without forbidden class names, and responds to keyboard", () => {
  const onItemClick = vi.fn();
  const { container } = render(
    <CircularCarousel items={SAMPLE_ITEMS} captions onItemClick={onItemClick} />,
  );

  const region = screen.getByRole("region", { name: "Philosophy ring carousel" });
  expect(region.getAttribute("aria-roledescription")).toBe("carousel");
  expect(container.querySelectorAll(".circular-carousel__card")).toHaveLength(2);
  expect(container.querySelector(".circular-carousel__title")?.textContent).toContain("Plato's Cave");
  expect(container.querySelector("[class*='caption']")).toBeNull();
  expect(container.querySelector("[class*='subtitle']")).toBeNull();

  fireEvent.keyDown(region, { key: "Enter" });
  expect(onItemClick).toHaveBeenCalledWith(SAMPLE_ITEMS[0], 0);
});

test("supports cylinder, orbit, and wheel presets safely", () => {
  const { container, rerender } = render(<CircularCarousel items={SAMPLE_ITEMS} preset="orbit" />);
  expect(container.querySelector(".circular-carousel")?.getAttribute("data-shape")).toBe("orbit");

  rerender(<CircularCarousel items={SAMPLE_ITEMS} preset="wheel" />);
  expect(container.querySelector(".circular-carousel")?.getAttribute("data-shape")).toBe("wheel");
  expect(container.querySelector(".circular-carousel")?.getAttribute("data-axis")).toBe("x");
});

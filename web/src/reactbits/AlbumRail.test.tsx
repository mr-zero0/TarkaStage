import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test, vi } from "vitest";

import { FORBIDDEN_IN_NO_AUDIO } from "../test-guard";
import { AlbumRail, type AlbumRailHandle, type AlbumRailItem } from "./AlbumRail";

const SAMPLE_ITEMS: AlbumRailItem[] = [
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
  {
    src: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>",
    alt: "Ship of Theseus planks",
    title: "Ship of Theseus",
    subtitle: "Greek · Thought experiment",
  },
];

test("renders AlbumRail carousel landmarks, slider, controls, and no forbidden no-audio classes", () => {
  const { container } = render(<AlbumRail items={SAMPLE_ITEMS} />);

  const region = screen.getByRole("region", {
    name: /Album rail/i,
  });
  expect(region.getAttribute("aria-roledescription")).toBe("carousel");
  expect(container.querySelector(".album-rail")).not.toBeNull();
  expect(container.querySelectorAll(FORBIDDEN_IN_NO_AUDIO)).toHaveLength(0);

  const slider = screen.getByRole("slider", { name: "Albums" });
  expect(slider.getAttribute("aria-valuemin")).toBe("1");
  expect(slider.getAttribute("aria-valuemax")).toBe("3");
  expect(slider.getAttribute("aria-valuenow")).toBe("1");

  expect(screen.getByRole("button", { name: "Previous album" })).toBeDefined();
  expect(screen.getByRole("button", { name: "Next album" })).toBeDefined();
  expect(screen.getByRole("button", { name: /Play Plato's Cave/i })).toBeDefined();
});

test("supports keyboard navigation, imperative ref handle, and selection/play callbacks", async () => {
  const onIndexChange = vi.fn();
  const onSelect = vi.fn();
  const onPlayChange = vi.fn();
  const ref = createRef<AlbumRailHandle>();

  render(
    <AlbumRail
      ref={ref}
      items={SAMPLE_ITEMS}
      onIndexChange={onIndexChange}
      onSelect={onSelect}
      onPlayChange={onPlayChange}
    />,
  );

  // Wait for fallback rAF if WebGL is unavailable in happy-dom
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });

  const region = screen.getByRole("region");
  fireEvent.keyDown(region, { key: "ArrowRight" });
  expect(onIndexChange).toHaveBeenLastCalledWith(1);
  expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("2");

  fireEvent.keyDown(region, { key: "Enter" });
  expect(onSelect).toHaveBeenCalledWith(SAMPLE_ITEMS[1], 1);
  expect(onPlayChange).toHaveBeenLastCalledWith(1, true);

  act(() => {
    ref.current?.stop();
  });
  expect(onPlayChange).toHaveBeenLastCalledWith(1, false);

  act(() => {
    ref.current?.goTo(2);
  });
  expect(onIndexChange).toHaveBeenLastCalledWith(2);

  act(() => {
    ref.current?.previous();
  });
  expect(onIndexChange).toHaveBeenLastCalledWith(1);
});

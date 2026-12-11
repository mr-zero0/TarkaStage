import {
  type MotionStyle,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { type PointerEvent, type ReactNode, useRef } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

/**
 * GPU-driven 3D tilt + spotlight card built with Motion.dev MotionValues and springs
 * (inspired by React Bits SpotlightCard). Updates pointer coordinates without React re-renders.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgb(242 194 107 / 0.16)",
}: SpotlightCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);

  const rotateX = useSpring(rawTiltX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawTiltY, { stiffness: 260, damping: 24 });

  const setSpotlight = (x: string, y: string, alpha: string) => {
    const node = card.current;
    if (!node) {
      return;
    }
    node.style.setProperty("--spot-x", x);
    node.style.setProperty("--spot-y", y);
    node.style.setProperty("--spot-alpha", alpha);
  };

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType === "touch" || !card.current) {
      return;
    }
    const targetNode = event.target as HTMLElement | null;
    if (targetNode?.closest("input[type='range']")) {
      rawTiltX.set(0);
      rawTiltY.set(0);
      return;
    }
    const rect = card.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setSpotlight(`${Math.round(px * 100)}%`, `${Math.round(py * 100)}%`, "1");
    rawTiltX.set((0.5 - py) * 6);
    rawTiltY.set((px - 0.5) * 6);
  };

  const onEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType === "touch") {
      return;
    }
    card.current?.style.setProperty("--spot-alpha", "1");
  };

  const onLeave = () => {
    setSpotlight("50%", "20%", "0");
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const style = {
    "--spot-x": "50%",
    "--spot-y": "20%",
    "--spot-alpha": "0",
    "--spot-colour": spotlightColor,
    rotateX: reduced ? 0 : rotateX,
    rotateY: reduced ? 0 : rotateY,
    transformPerspective: 900,
  } as MotionStyle;

  return (
    <motion.div
      ref={card}
      className={`spotlight-card ${className}`.trim()}
      style={style}
      onPointerMove={onMove}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onPointerCancel={onLeave}
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
    >
      <span className="spotlight-card-rim" aria-hidden="true" />
      {children}
    </motion.div>
  );
}

import { motion, useReducedMotion } from "motion/react";

/**
 * Original geometric emblem for TarkaStage (CC0-1.0 / MIT, zero third-party assets).
 * Supports Motion.dev pathLength draw-in choreography when `animated` is true.
 */
export function BrandMark({
  className,
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const reduced = useReducedMotion();
  const animatePaths = animated && !reduced;

  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7"
        fill="var(--theatre, #24160f)"
        stroke="var(--theatre-raised, #3b281c)"
      />
      <motion.circle
        cx="16"
        cy="7.8"
        r="2.9"
        fill="var(--lamp, #f2c26b)"
        initial={animatePaths ? { scale: 0.4, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.15 }}
      />
      <motion.path
        d="M7.5 16Q16 12.2 24.5 16"
        stroke="var(--cloth, #f6ebd5)"
        strokeWidth="2.8"
        strokeLinecap="round"
        initial={animatePaths ? { pathLength: 0, opacity: 0.3 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M16 14.3V21"
        stroke="var(--cloth, #f6ebd5)"
        strokeWidth="2.8"
        strokeLinecap="round"
        initial={animatePaths ? { pathLength: 0, opacity: 0.3 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M8.5 26.6Q16 23.8 23.5 26.6"
        stroke="var(--dye-red, #a63a2b)"
        strokeWidth="2.6"
        strokeLinecap="round"
        initial={animatePaths ? { pathLength: 0, opacity: 0.3 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

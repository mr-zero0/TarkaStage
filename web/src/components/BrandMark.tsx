import { motion, useReducedMotion } from "motion/react";

/**
 * Original animated optical-lens & Tarka (logic) emblem for TarkaLens (CC0-1.0 / MIT).
 * Combines a calibrated circular lens aperture, a glowing amber focal point, and a
 * balanced T (Tarka) beam—with Motion.dev draw-in and gentle reticle rotation when `animated`.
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
      {/* Outer optical lens rim */}
      <motion.circle
        cx="16"
        cy="16"
        r="11.2"
        stroke="var(--dye-red, #a63a2b)"
        strokeWidth="1.9"
        strokeLinecap="round"
        initial={animatePaths ? { pathLength: 0, opacity: 0.35 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* Rotating optical calibration arcs */}
      <motion.g
        style={{ transformOrigin: "16px 16px" }}
        initial={animatePaths ? { rotate: -24, opacity: 0 } : false}
        animate={
          animatePaths
            ? { rotate: 336, opacity: 1 }
            : { rotate: 0, opacity: 1 }
        }
        transition={
          animatePaths
            ? {
                rotate: { duration: 28, repeat: Infinity, ease: "linear" },
                opacity: { duration: 0.55, delay: 0.2 },
              }
            : { duration: 0 }
        }
      >
        <path
          d="M9.1 10.6A8.8 8.8 0 0 1 22.9 10.6"
          stroke="var(--lamp, #f2c26b)"
          strokeOpacity="0.62"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M22.9 21.4A8.8 8.8 0 0 1 9.1 21.4"
          stroke="var(--lamp, #f2c26b)"
          strokeOpacity="0.45"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </motion.g>
      {/* Focal amber insight spark */}
      <motion.circle
        cx="16"
        cy="9.2"
        r="2.1"
        fill="var(--lamp, #f2c26b)"
        style={{ transformOrigin: "16px 9.2px" }}
        initial={animatePaths ? { scale: 0.3, opacity: 0 } : false}
        animate={
          animatePaths
            ? { scale: [1, 1.14, 1], opacity: [0.92, 1, 0.92] }
            : { scale: 1, opacity: 1 }
        }
        transition={
          animatePaths
            ? {
                scale: { duration: 3.4, repeat: Infinity, ease: "easeInOut", delay: 0.2 },
                opacity: { duration: 3.4, repeat: Infinity, ease: "easeInOut", delay: 0.2 },
              }
            : { duration: 0.3 }
        }
      />
      {/* Stylized T (Tarka) balanced logic beam and grounding stem */}
      <motion.path
        d="M10.4 14.8Q16 12 21.6 14.8"
        stroke="var(--cloth, #f6ebd5)"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={animatePaths ? { pathLength: 0, opacity: 0.3 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M16 13.4V22.4"
        stroke="var(--cloth, #f6ebd5)"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={animatePaths ? { pathLength: 0, opacity: 0.3 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

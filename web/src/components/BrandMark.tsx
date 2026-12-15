import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";

/**
 * Animated TarkaLens emblem (CC0-1.0 / MIT): magnifying optical lens, living
 * flame of insight, and open book of philosophy—harmonized with TarkaLens's
 * warm shadow-theatre palette (--theatre, --cloth, --lamp, --dye-red).
 */
export function BrandMark({
  className,
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const animateFluid = animated && !reduced;

  const lensGlowId = `tl-lens-glow-${uid}`;
  const flameOuterId = `tl-flame-outer-${uid}`;
  const flameInnerId = `tl-flame-inner-${uid}`;
  const rimGradId = `tl-rim-grad-${uid}`;
  const classes = [className, animateFluid ? "brand-mark--animated" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.svg
      className={classes || undefined}
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      focusable="false"
      whileHover={animateFluid ? { scale: 1.06 } : undefined}
      whileTap={animateFluid ? { scale: 0.96 } : undefined}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
    >
      <defs>
        <radialGradient id={lensGlowId} cx="50%" cy="42%" r="54%">
          <stop offset="0%" stopColor="#f2c26b" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#d97a38" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#24160f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimGradId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#f6ebd5" />
          <stop offset="55%" stopColor="#e8d6b6" />
          <stop offset="100%" stopColor="#c9b79a" />
        </linearGradient>
        <linearGradient id={flameOuterId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#ffb300" />
          <stop offset="55%" stopColor="#ff9800" />
          <stop offset="100%" stopColor="#d97a38" />
        </linearGradient>
        <linearGradient id={flameInnerId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#fff3cf" />
          <stop offset="60%" stopColor="#f2c26b" />
          <stop offset="100%" stopColor="#ffb300" />
        </linearGradient>
      </defs>

      <g transform="translate(112, 110)">
        {/* Subtle illuminated glass aura inside the lens */}
        <circle
          className="bm-glow"
          cx="0"
          cy="0"
          r="76"
          fill={`url(#${lensGlowId})`}
        />

        {/* Inner calibration lens ring with slow orbital sheen */}
        <circle
          className="bm-reticle"
          cx="0"
          cy="0"
          r="77"
          stroke="var(--lamp, #f2c26b)"
          strokeWidth="3"
          strokeOpacity="0.46"
          strokeDasharray="110 28 42 28"
        />

        {/* Magnifying lens handle along the 42deg optical axis */}
        <g transform="rotate(42)">
          <g className="bm-handle">
            <rect
              x="75"
              y="-11"
              width="16"
              height="22"
              rx="4"
              fill="var(--dye-red, #a63a2b)"
            />
            <rect
              x="86"
              y="-11"
              width="37"
              height="22"
              rx="10"
              fill={`url(#${rimGradId})`}
            />
            <rect
              x="92"
              y="-6.5"
              width="24"
              height="3.5"
              rx="1.75"
              fill="var(--lamp, #f2c26b)"
              fillOpacity="0.45"
            />
          </g>
        </g>

        {/* Outer magnifying lens rim */}
        <circle
          className="bm-rim"
          cx="0"
          cy="0"
          r="94"
          stroke={`url(#${rimGradId})`}
          strokeWidth="13"
          strokeLinecap="round"
        />

        {/* Living dual-layer flame of insight */}
        <g transform="translate(0, -26)">
          <g className="bm-flame-outer">
            <path
              d="M 0 -45 C 15 -25, 23 -12, 16 8 C 11 19, -11 19, -16 8 C -23 -12, -15 -25, 0 -45 Z M 0 -38 C -7 -25, -12 -12, -7 2 C -4 7, 4 7, 7 2 C 12 -12, 7 -25, 0 -38 Z"
              fill={`url(#${flameOuterId})`}
            />
          </g>
          <g className="bm-flame-inner">
            <path
              d="M 0 -35 C 12 -23, 14 -10, 8 0 C 15 -18, 0 -42, 0 -42 C 0 -42, -15 -18, -8 0 C -14 -10, -12 -23, 0 -35 Z"
              fill={`url(#${flameInnerId})`}
            />
          </g>
        </g>

        {/* Open book of inquiry with warm terracotta covers and cloth pages */}
        <g className="bm-book" transform="translate(0, 0)">
          <g className="bm-page-left">
            <path
              d="M -2 -1 C -15 -10, -35 -15, -61 -2 C -63 -1, -64 1, -64 3 L -64 33 C -64 35, -63 36, -61 35 C -35 22, -15 27, -2 36 Z"
              fill="var(--dye-red, #a63a2b)"
            />
            <path
              d="M -8 1 C -18 -8, -34 -11, -56 -1 L -56 26 C -34 16, -18 19, -8 28 Z"
              fill="var(--cloth, #f6ebd5)"
              fillOpacity="0.96"
            />
            <path
              d="M -3 33 C -15 25, -35 20, -58 31 L -58 27 C -35 16, -15 21, -3 29 Z"
              fill="var(--theatre, #24160f)"
              fillOpacity="0.82"
            />
          </g>

          <g className="bm-page-right">
            <path
              d="M 2 -1 C 15 -10, 35 -15, 61 -2 C 63 -1, 64 1, 64 3 L 64 33 C 64 35, 63 36, 61 35 C 35 22, 15 27, 2 36 Z"
              fill="var(--dye-red, #a63a2b)"
            />
            <path
              d="M 8 1 C 18 -8, 34 -11, 56 -1 L 56 26 C 34 16, 18 19, 8 28 Z"
              fill="var(--cloth, #f6ebd5)"
              fillOpacity="0.96"
            />
            <path
              d="M 3 33 C 15 25, 35 20, 58 31 L 58 27 C 35 16, 15 21, 3 29 Z"
              fill="var(--theatre, #24160f)"
              fillOpacity="0.82"
            />
          </g>

          {/* Center book spine */}
          <path d="M -2 -1 L 2 -1 L 2 36 L -2 36 Z" fill="var(--lamp, #f2c26b)" />
        </g>
      </g>
    </motion.svg>
  );
}

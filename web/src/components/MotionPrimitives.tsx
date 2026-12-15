import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { type ReactNode, useRef } from "react";

/**
 * Kinetic highlighter block sweep reveal inspired by landonorris.com/on-track:
 * an amber/gold bar wipes across the line before settling into crisp text.
 */
export function HighlightWipe({
  children,
  delay = 0,
  accent = "lamp",
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  accent?: "lamp" | "red";
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={`hw-wrap ${className}`.trim()}>{children}</span>;
  }

  return (
    <span className={`hw-wrap ${className}`.trim()}>
      <motion.span
        className="hw-text"
        initial={{ opacity: 0.08 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.32, delay: delay + 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.span>
      <motion.span
        aria-hidden="true"
        className={`hw-bar hw-bar--${accent}`}
        initial={{ scaleX: 0, transformOrigin: "0% 50%" }}
        whileInView={{
          scaleX: [0, 1, 1, 0],
          transformOrigin: ["0% 50%", "0% 50%", "100% 50%", "100% 50%"],
        }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{
          duration: 0.72,
          delay,
          times: [0, 0.42, 0.56, 1],
          ease: [0.65, 0.05, 0, 1],
        }}
      />
    </span>
  );
}

/**
 * Optical astrolabe & 7-tradition constellation dial tailored to TarkaLens's
 * philosophy lens theme (Greek, Indian, Chinese, African, Modern, Global, Logic).
 */
export function TraditionPrismSvg({ className = "" }: { className?: string }) {
  const reduced = useReducedMotion();

  return (
    <svg
      className={`tradition-dial-svg ${reduced ? "" : "is-animated"} ${className}`.trim()}
      viewBox="0 0 96 52"
      fill="none"
      aria-hidden="true"
    >
      {/* Concentric optical arcs */}
      <ellipse
        cx="48"
        cy="26"
        rx="42"
        ry="20"
        stroke="rgb(242 194 107 / 0.25)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle
        cx="48"
        cy="26"
        r="19"
        stroke="rgb(246 235 213 / 0.2)"
        strokeWidth="1.2"
      />
      {/* Rotating inner focal ring + 7 tradition star nodes */}
      <g className="tradition-dial-orbit">
        <circle
          cx="48"
          cy="26"
          r="14"
          stroke="#f2c26b"
          strokeOpacity="0.6"
          strokeWidth="1.3"
          strokeDasharray="18 10 8 10"
        />
        <circle cx="48" cy="12" r="2.1" fill="#f2c26b" />
        <circle cx="60" cy="18" r="1.9" fill="#f6ebd5" />
        <circle cx="61" cy="32" r="2" fill="#a63a2b" />
        <circle cx="51" cy="40" r="1.9" fill="#f2c26b" />
        <circle cx="37" cy="36" r="2" fill="#f6ebd5" />
        <circle cx="35" cy="22" r="1.9" fill="#a63a2b" />
        <circle cx="42" cy="14" r="1.7" fill="#ff9800" />
      </g>
      {/* Central diamond focal prism */}
      <polygon
        points="48,19 54,26 48,33 42,26"
        fill="#a63a2b"
        stroke="#f2c26b"
        strokeWidth="1.3"
      />
      <circle cx="48" cy="26" r="2.2" fill="#f2c26b" />
    </svg>
  );
}

/**
 * Animated optical astrolabe & laurel crest for the scroll-scrubbed Manifesto
 * band—mirrors on-track's centered floating helmet + animated laurel wreath.
 */
export function OrbitalCrest({ className = "" }: { className?: string }) {
  const reduced = useReducedMotion();

  return (
    <div className={`orbital-crest ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 280 140" fill="none">
        {/* Left & right stylized laurel arcs */}
        <motion.path
          d="M92 108 C62 96, 48 68, 56 36"
          stroke="#f2c26b"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0, opacity: 0.2 }}
          whileInView={{ pathLength: 1, opacity: 0.9 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d="M188 108 C218 96, 232 68, 224 36"
          stroke="#f2c26b"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0, opacity: 0.2 }}
          whileInView={{ pathLength: 1, opacity: 0.9 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Laurel tick leaves */}
        {[
          [66, 92, 54, 82],
          [56, 74, 42, 66],
          [53, 55, 40, 48],
          [214, 92, 226, 82],
          [224, 74, 238, 66],
          [227, 55, 240, 48],
        ].map(([x1, y1, x2, y2], idx) => (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#f2c26b"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
        {/* Center optical dial */}
        <circle
          cx="140"
          cy="70"
          r="42"
          stroke="rgb(246 235 213 / 0.22)"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <circle cx="140" cy="70" r="24" stroke="#a63a2b" strokeWidth="1.6" strokeOpacity="0.8" />
        <circle cx="140" cy="70" r="5" fill="#f2c26b" />
      </svg>
    </div>
  );
}

/**
 * Colossal scroll-scrubbed numeral tunnel inspired by on-track's giant "51 PODIUMS"
 * sequence: scales a monumental "40" smoothly into crisp lockup alongside "LESSONS".
 */
export function MonumentalNumeralBand() {
  const bandRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: bandRef,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 105, damping: 24, restDelta: 0.001 });
  const numScale = useTransform(smooth, [0.06, 0.48, 0.85], [3.6, 1, 0.92]);
  const numOpacity = useTransform(smooth, [0.02, 0.26, 0.85, 1], [0.16, 1, 1, 0.45]);
  const numY = useTransform(smooth, [0.06, 0.48], [-32, 0]);
  const labelX = useTransform(smooth, [0.22, 0.52], [44, 0]);
  const labelOpacity = useTransform(smooth, [0.2, 0.48], [0, 1]);
  const ringScale = useTransform(smooth, [0.18, 0.56], [0.65, 1.18]);
  const ringOpacity = useTransform(smooth, [0.18, 0.44, 0.72], [0, 0.5, 0.14]);

  return (
    <section
      ref={bandRef}
      className="monumental-band"
      aria-label="Forty visual philosophy lessons"
    >
      <div className="monumental-sticky">
        <motion.div
          className="monumental-halo"
          aria-hidden="true"
          style={reduced ? undefined : { scale: ringScale, opacity: ringOpacity }}
        />
        <div className="monumental-lockup">
          <motion.span
            className="monumental-figure"
            style={
              reduced ? undefined : { scale: numScale, opacity: numOpacity, y: numY }
            }
          >
            40
          </motion.span>
          <motion.div
            className="monumental-meta"
            style={reduced ? undefined : { x: labelX, opacity: labelOpacity }}
          >
            <span className="monumental-word">LESSONS</span>
            <span className="monumental-sub">
              20 THINKERS &middot; 7 TRADITIONS &middot; 292 MASTERED TRACKS
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const MARQUEE_TOP = [
  "SOCRATES",
  "PLATO'S CAVE",
  "NĀGĀRJUNA",
  "WU WEI",
  "STOIC CONTROL",
  "KANT'S TEST",
  "ZHUĀNGZI",
  "UBUNTU",
] as const;

const MARQUEE_BOTTOM = [
  "SHIP OF THESEUS",
  "IBN SĪNĀ",
  "ADVAITA",
  "JOHN RAWLS",
  "ZERA YACOB",
  "GOLDEN MEAN",
  "ATHEISM",
  "THEISM",
] as const;

/**
 * Dual-row counter-drifting kinetic ticker (inspired by on-track's dual marquee
 * bands) that shifts slightly with scroll progress without overflowing viewport width.
 */
export function KineticMarqueeBand() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const shiftLeft = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const shiftRight = useTransform(scrollYProgress, [0, 1], [-140, 0]);

  return (
    <section
      ref={ref}
      className="kinetic-marquee"
      aria-label="Featured thinkers and ideas ribbon"
    >
      <motion.div
        className="kinetic-marquee-row"
        style={reduced ? undefined : { x: shiftLeft }}
      >
        <div className="kinetic-marquee-strip kinetic-marquee-strip--left">
          {[...MARQUEE_TOP, ...MARQUEE_TOP].map((label, i) => (
            <span key={`t-${i}`} className="kinetic-marquee-item">
              <span className="kinetic-marquee-dot" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </motion.div>

      <motion.div
        className="kinetic-marquee-row"
        style={reduced ? undefined : { x: shiftRight }}
      >
        <div className="kinetic-marquee-strip kinetic-marquee-strip--right">
          {[...MARQUEE_BOTTOM, ...MARQUEE_BOTTOM].map((label, i) => (
            <span key={`b-${i}`} className="kinetic-marquee-item is-alt">
              <span className="kinetic-marquee-dot" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

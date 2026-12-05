import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { type PointerEvent, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import { type Address, type Mode, buildAddress } from "../address";
import BlurText from "../reactbits/BlurText";
import { SpotlightCard } from "../reactbits/SpotlightCard";
import { BAMBOO } from "../stage/bamboo";
import { CAVE } from "../stage/cave";
import type { StageFrame } from "../stage/motion";
import { SCALE } from "../stage/scale";
import type { AnyScene } from "../stage/scenes";
import { Stage } from "../stage/Stage";
import { navigate } from "../useAddress";
import { BrandMark } from "./BrandMark";
import { HomeHeroCanvas } from "./HomeHeroCanvas";
import { TraditionGlyph } from "./TraditionGlyph";

interface FeaturedScene {
  id: string;
  label: string;
  slug: string;
  tradition: string;
  hook: string;
  paramName: string;
  controlLabel: string;
  defaultValue: number;
  baseParams: Record<string, unknown>;
  kind: AnyScene;
}

const FEATURED: readonly FeaturedScene[] = [
  {
    id: "platos-cave",
    label: "Plato's Cave",
    slug: "platos-cave",
    tradition: "Greek · Philosopher",
    hook: "Slide daylight to watch a watcher step past shadows into open sun.",
    paramName: "daylight",
    controlLabel: "Daylight",
    defaultValue: 60,
    baseParams: { freed: true },
    kind: CAVE as unknown as AnyScene,
  },
  {
    id: "golden-mean",
    label: "Golden Mean",
    slug: "golden-mean",
    tradition: "Greek · Philosopher",
    hook: "Slide boldness between fear and recklessness to level Aristotle's beam.",
    paramName: "boldness",
    controlLabel: "Boldness",
    defaultValue: 50,
    baseParams: { settled: true },
    kind: SCALE as unknown as AnyScene,
  },
  {
    id: "wu-wei",
    label: "Daoist Flow",
    slug: "wu-wei",
    tradition: "Chinese · School",
    hook: "Slide force up to watch rigid posts snap while bamboo bends intact.",
    paramName: "force",
    controlLabel: "Force",
    defaultValue: 20,
    baseParams: { wind: true },
    kind: BAMBOO as unknown as AnyScene,
  },
];

const MODE_LABELS: readonly { mode: Mode; label: string; detail: string }[] = [
  { mode: "interactive", label: "Interactive", detail: "Live stage + sound" },
  { mode: "audio_only", label: "Audio only", detail: "Distraction-free listening" },
  { mode: "no_audio", label: "No audio", detail: "Quiet reading + motion" },
];

const PILLARS = [
  {
    kind: "stage",
    title: "60 FPS Shadow Stage",
    detail: "Custom WebGL puppet stages react live to sliders and choices.",
  },
  {
    kind: "languages",
    title: "22 Indian Languages",
    detail: "Built for English plus all 22 Scheduled languages of India.",
  },
  {
    kind: "quiet",
    title: "Pure Silent Reading",
    detail: "Switch to No audio anytime for clean visuals with zero distractions.",
  },
] as const;

/** Landing highlight combining scroll-linked depth, animated glyphs, and live interactive preview. */
export function HomeHero({ address }: { address: Address }) {
  const [selectedId, setSelectedId] = useState(FEATURED[0].id);
  const [slider, setSlider] = useState<number | null>(null);
  const [lampFocus, setLampFocus] = useState({ x: 0.62, y: 0.34 });
  const readout = useRef<HTMLOutputElement>(null);
  const heroSection = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroSection,
    offset: ["start start", "end start"],
  });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });
  const showcaseY = useTransform(smoothScroll, [0, 1], [0, -16]);
  const showcaseScale = useTransform(smoothScroll, [0, 1], [1, 0.968]);
  const hasObserver = typeof IntersectionObserver === "function";

  const active = FEATURED.find((item) => item.id === selectedId) ?? FEATURED[0];
  const value = slider ?? active.defaultValue;

  const target = useMemo(
    () => active.kind.target({ ...active.baseParams, [active.paramName]: value }, value),
    [active, value],
  );

  const format = useMemo(
    () => ({
      numbers: new Intl.NumberFormat(address.lang || "en"),
      percent: new Intl.NumberFormat(address.lang || "en", { style: "percent" }),
      max: 100,
    }),
    [address.lang],
  );

  const showReadout = useCallback(
    (frame: StageFrame) => {
      if (readout.current) {
        readout.current.textContent = active.kind.readout(frame, format);
      }
    },
    [active, format],
  );

  useLayoutEffect(() => showReadout(target), [showReadout, target]);

  const onHeroMove = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      setLampFocus({
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height,
      });
    }
  };

  const scrollToCollection = () => {
    const targetNode = document.getElementById("collection");
    if (targetNode && typeof targetNode.scrollIntoView === "function") {
      targetNode.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="hero-wrap">
      <section
        ref={heroSection}
        className="hero"
        aria-label="Introduction"
        onPointerMove={onHeroMove}
      >
        <HomeHeroCanvas focusX={lampFocus.x} focusY={lampFocus.y} />

        <div className="hero-grid">
          <div className="hero-copy">
            <h1 className="app-name">
              <BrandMark className="app-mark" animated />
              TarkaStage
            </h1>

            <div className="hero-headline">
              <BlurText
                text="Philosophy in plain motion."
                trigger="load"
                direction="bottom"
                delay={55}
                stepDuration={0.3}
                blur={8}
                distance={14}
                className="hero-title"
              />
            </div>

            <motion.p
              className="hero-lead"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.36, delay: 0.12 }}
            >
              Big ideas from Indian, Greek, Chinese, African, and modern traditions—told in everyday
              language through live visual stages and calm audio.
            </motion.p>

            <div className="hero-modes" role="group" aria-label="Sensory modes">
              {MODE_LABELS.map(({ mode, label, detail }) => {
                const current = address.mode === mode;
                return (
                  <motion.button
                    key={mode}
                    type="button"
                    className={current ? "mode-chip active" : "mode-chip"}
                    aria-pressed={current}
                    whileHover={reduced ? undefined : { y: -1 }}
                    whileTap={reduced ? undefined : { scale: 0.985 }}
                    onClick={() =>
                      navigate(buildAddress({ ...address, mode }), { replace: true })
                    }
                  >
                    {current ? (
                      <motion.span
                        layoutId="hero-mode-active"
                        className="mode-chip-glow"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    ) : null}
                    <span className="mode-chip-text">
                      <strong>{label}</strong>
                      <span>{detail}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="hero-actions">
              <motion.button
                type="button"
                className="hero-primary"
                whileHover={reduced ? undefined : { y: -1, scale: 1.01 }}
                whileTap={reduced ? undefined : { scale: 0.98 }}
                onClick={scrollToCollection}
              >
                Explore philosophies
              </motion.button>
            </div>
          </div>

          <motion.div
            className="hero-showcase-parallax"
            style={reduced ? undefined : { y: showcaseY, scale: showcaseScale }}
          >
            <SpotlightCard className="showcase-card">
              <div className="showcase-tabs" role="tablist" aria-label="Featured interactive scenes">
                {FEATURED.map((item) => {
                  const selected = item.id === active.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={selected ? "showcase-tab active" : "showcase-tab"}
                      onClick={() => {
                        setSelectedId(item.id);
                        setSlider(null);
                      }}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="hero-preview-tab"
                          className="showcase-tab-bg"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        />
                      ) : null}
                      <span className="showcase-tab-label">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="showcase-stage">
                <Stage
                  key={active.id}
                  kind={active.kind}
                  target={target}
                  quick={slider !== null}
                  label={`${active.label}: ${active.hook}`}
                  onFrame={showReadout}
                />
              </div>

              <motion.div
                key={active.id}
                className="showcase-body"
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="showcase-meta">
                  <span>{active.tradition}</span>
                  <span>{active.controlLabel}</span>
                </div>
                <p className="showcase-hook">{active.hook}</p>
                <div className="scrub showcase-scrub">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={value}
                    aria-label={`Preview control: ${active.controlLabel}`}
                    onChange={(event) => setSlider(Number(event.target.value))}
                  />
                  <output ref={readout} />
                </div>
                <div className="showcase-footer">
                  <button
                    type="button"
                    className="quiet-button showcase-open"
                    onClick={() =>
                      navigate(buildAddress({ ...address, module: active.slug, scene: null }))
                    }
                  >
                    Open full lesson
                  </button>
                </div>
              </motion.div>
            </SpotlightCard>
          </motion.div>
        </div>
      </section>

      <div className="hero-pillars" aria-label="Platform highlights">
        {PILLARS.map((pillar, index) => (
          <motion.div
            key={pillar.title}
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
            whileInView={hasObserver ? { opacity: 1, y: 0, scale: 1 } : undefined}
            animate={hasObserver ? undefined : { opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 260, damping: 26, delay: index * 0.08 }
            }
          >
            <SpotlightCard className="pillar-card">
              <TraditionGlyph kind={pillar.kind} />
              <div>
                <h3 className="pillar-title">{pillar.title}</h3>
                <p className="pillar-detail">{pillar.detail}</p>
              </div>
            </SpotlightCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

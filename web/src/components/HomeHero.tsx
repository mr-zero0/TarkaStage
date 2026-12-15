import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { type PointerEvent as ReactPointerEvent, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import { type Address, buildAddress } from "../address";
import Antigravity from "../reactbits/Antigravity";
import BlurText from "../reactbits/BlurText";
import { Magnet } from "../reactbits/Magnet";
import { ShinyText } from "../reactbits/ShinyText";
import { SpotlightCard } from "../reactbits/SpotlightCard";
import { BAMBOO } from "../stage/bamboo";
import { CAVE } from "../stage/cave";
import { COSMOS_LENS } from "../stage/cosmosLens";
import { FIRST_SPARK } from "../stage/firstSpark";
import type { StageFrame } from "../stage/motion";
import { SCALE } from "../stage/scale";
import type { AnyScene } from "../stage/scenes";
import { Stage } from "../stage/Stage";
import { navigate } from "../useAddress";
import { BrandMark } from "./BrandMark";
import { ClarityPrototypeSection, ModesPrototypeSection } from "./LandingPrototypes";
import {
  HighlightWipe,
  MonumentalNumeralBand,
  OrbitalCrest,
  TraditionPrismSvg,
} from "./MotionPrimitives";

interface FeaturedScene {
  id: string;
  label: string;
  slug: string;
  tradition: string;
  hook: string;
  analogy: string;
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
    analogy: "Like stepping out of a dim movie theater into noon sunlight—habits feel whole until real light arrives.",
    paramName: "daylight",
    controlLabel: "Daylight",
    defaultValue: 60,
    baseParams: { freed: true },
    kind: CAVE as unknown as AnyScene,
  },
  {
    id: "atheism-naturalism",
    label: "Atheism",
    slug: "atheism-naturalism",
    tradition: "Global · School",
    hook: "Slide clarity to sweep away mist and chart stars by evidence alone.",
    analogy: "Like turning a telescope from foggy guess to crisp sky—honest wonder grows without needing a script above.",
    paramName: "clarity",
    controlLabel: "Clarity",
    defaultValue: 65,
    baseParams: {},
    kind: COSMOS_LENS as unknown as AnyScene,
  },
  {
    id: "theism-sacred-order",
    label: "Theism",
    slug: "theism-sacred-order",
    tradition: "Global · School",
    hook: "Slide warmth to trace sacred meaning grounding existence from within.",
    analogy: "Like three glowing lamps sharing one sustaining flame—existence rests on a purposeful source.",
    paramName: "reverence",
    controlLabel: "Warmth",
    defaultValue: 65,
    baseParams: {},
    kind: FIRST_SPARK as unknown as AnyScene,
  },
  {
    id: "golden-mean",
    label: "Golden Mean",
    slug: "golden-mean",
    tradition: "Greek · Philosopher",
    hook: "Slide boldness between fear and recklessness to level Aristotle's beam.",
    analogy: "Courage sits on the balanced fulcrum between freezing at risk and rushing blindly into danger.",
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
    analogy: "Swimming at an angle across a river carries you farther than punching straight upstream against the current.",
    paramName: "force",
    controlLabel: "Force",
    defaultValue: 20,
    baseParams: { wind: true },
    kind: BAMBOO as unknown as AnyScene,
  },
];

/**
 * Landing showcase combining a centered interactive WebGL2 hero, parallax theatre horizon,
 * and three scroll-storytelling interactive prototype sections.
 */
export function HomeHero({ address }: { address: Address }) {
  const [selectedId, setSelectedId] = useState(FEATURED[0].id);
  const [slider, setSlider] = useState<number | null>(null);
  const [veilPercent, setVeilPercent] = useState(66);
  const [draggingVeil, setDraggingVeil] = useState(false);
  const [scrollBeat, setScrollBeat] = useState(0);
  const readout = useRef<HTMLOutputElement>(null);
  const heroSection = useRef<HTMLElement>(null);
  const prototypeSection = useRef<HTMLElement>(null);
  const splitBox = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroSection,
    offset: ["start start", "end start"],
  });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const veilY = useTransform(smoothScroll, [0, 1], [0, 48]);
  const veilOpacity = useTransform(smoothScroll, [0, 0.9], [1, 0.28]);
  const copyY = useTransform(smoothScroll, [0, 1], [0, -28]);
  const copyOpacity = useTransform(smoothScroll, [0, 0.85], [1, 0.55]);
  const waveBackY = useTransform(smoothScroll, [0, 1], [0, 26]);
  const waveMidY = useTransform(smoothScroll, [0, 1], [0, 14]);
  const cueOpacity = useTransform(smoothScroll, [0, 0.2], [1, 0]);
  const cueVisibility = useTransform(smoothScroll, (v) => (v > 0.18 ? "hidden" : "visible"));
  const navBrandOpacity = useTransform(smoothScroll, [0.12, 0.34], [0, 1]);
  const navBrandY = useTransform(smoothScroll, [0.12, 0.34], [6, 0]);

  const { scrollYProgress: protoProgress } = useScroll({
    target: prototypeSection,
    offset: ["start end", "end end"],
  });
  const smoothProto = useSpring(protoProgress, { stiffness: 115, damping: 24, restDelta: 0.001 });
  const protoY = useTransform(smoothProto, [0, 0.28], [36, 0]);
  const protoScale = useTransform(smoothProto, [0, 0.34, 0.85, 1], [0.94, 1, 1, 0.97]);
  const protoRotateX = useTransform(smoothProto, [0, 0.34], [7, 0]);
  const protoOpacity = useTransform(smoothProto, [0, 0.24], [0.68, 1]);
  const arcLength = useTransform(smoothProto, [0.14, 0.92], [0.08, 1]);
  const beatRailScale = useTransform(smoothProto, [0.16, 0.9], [0, 1]);

  useMotionValueEvent(smoothProto, "change", (v) => {
    const next = v < 0.42 ? 0 : v < 0.72 ? 1 : 2;
    setScrollBeat((prev) => (prev === next ? prev : next));
  });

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

  const scrollTo = (elementId: string) => {
    const targetNode = document.getElementById(elementId);
    if (targetNode && typeof targetNode.scrollIntoView === "function") {
      targetNode.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  };

  const updateVeilFromClientY = (clientY: number) => {
    const rect = splitBox.current?.getBoundingClientRect();
    if (!rect || rect.height <= 0) return;
    const pct = Math.round(((clientY - rect.top) / rect.height) * 100);
    setVeilPercent(Math.max(44, Math.min(78, pct)));
  };

  const onVeilPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDraggingVeil(true);
    updateVeilFromClientY(event.clientY);
  };

  const onVeilPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggingVeil) return;
    updateVeilFromClientY(event.clientY);
  };

  const onVeilPointerUp = () => {
    setDraggingVeil(false);
  };

  return (
    <div className="hero-wrap">
      <motion.div
        className="home-sticky-glass"
        aria-hidden="true"
        style={reduced ? undefined : { opacity: navBrandOpacity }}
      >
        <motion.div
          className="home-sticky-brand"
          style={reduced ? undefined : { y: navBrandY }}
        >
          <BrandMark className="home-sticky-mark" animated />
          <span>
            Tarka<span className="brand-lens">Lens</span>
          </span>
        </motion.div>
      </motion.div>

      <section ref={heroSection} className="hero hero--centered" aria-label="Introduction">
        <div className="hero-watermark" aria-hidden="true">
          <span>TARKA</span>
          <span>LENS</span>
        </div>

        <motion.div
          className="hero-veil-wrap"
          aria-hidden="true"
          style={reduced ? undefined : { y: veilY, opacity: veilOpacity }}
        >
          <Antigravity
            className="hero-field"
            colors={["#f2c26b", "#d97a38", "#a63a2b", "#f6ebd5"]}
            count={1500}
            magnetRadius={9}
            ringRadius={7}
            particleSize={0.9}
            autoAnimate
            interactive
            clickBurst
            opacity={0.94}
          />
        </motion.div>

        <div className="hero-lamp-beam" aria-hidden="true" />

        <motion.div
          className="hero-center"
          style={reduced ? undefined : { y: copyY, opacity: copyOpacity }}
        >
          <h1 className="app-name app-name--hero">
            <BrandMark className="app-mark app-mark--hero" animated />
            <span className="brand-wordmark">
              Tarka<span className="brand-lens">Lens</span>
            </span>
          </h1>

          <motion.div
            className="hero-kicker"
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.35, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            <ShinyText text="Philosophy Explained Simply" disabled={Boolean(reduced)} />
          </motion.div>

          <div className="hero-headline">
            <BlurText
              text="See logic in plain motion."
              trigger="load"
              direction="bottom"
              delay={55}
              stepDuration={0.3}
              blur={8}
              distance={14}
              className="hero-title"
            />
          </div>

          <p className="hero-lead">
            <HighlightWipe delay={0.12}>
              Big ideas across world traditions—seen in plain motion graphics and calm audio.
            </HighlightWipe>
          </p>

          <motion.div
            className="hero-actions"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.34, delay: 0.24 }}
          >
            <Magnet>
              <motion.button
                type="button"
                className="hero-primary"
                whileTap={reduced ? undefined : { scale: 0.98 }}
                onClick={() => scrollTo("collection")}
              >
                Explore philosophies
              </motion.button>
            </Magnet>
            <button
              type="button"
              className="quiet-button hero-secondary"
              onClick={() => scrollTo("prototype-stage")}
            >
              See it in motion &#8595;
            </button>
          </motion.div>

          <div className="hero-telemetry-bento" aria-label="Platform telemetry">
            <div className="telemetry-cell telemetry-cell--traditions">
              <span className="telemetry-kicker">
                <HighlightWipe delay={0.08}>TRADITIONS</HighlightWipe>
              </span>
              <div className="telemetry-dial-row">
                <strong className="telemetry-figure">07</strong>
                <TraditionPrismSvg className="telemetry-dial-svg" />
              </div>
              <span className="telemetry-sub">Greek &middot; Indian &middot; Chinese &middot; Global</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-kicker">
                <HighlightWipe delay={0.14}>MODULES</HighlightWipe>
              </span>
              <strong className="telemetry-figure">40</strong>
              <span className="telemetry-sub">20 Thinkers &middot; 7 Traditions</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-kicker">
                <HighlightWipe delay={0.2}>MODES</HighlightWipe>
              </span>
              <strong className="telemetry-figure">03</strong>
              <span className="telemetry-sub">Stage &middot; Audio &middot; Silent</span>
            </div>
            <div className="telemetry-cell telemetry-cell--accent">
              <span className="telemetry-kicker">
                <HighlightWipe delay={0.26} accent="red">BILINGUAL AUDIO</HighlightWipe>
              </span>
              <strong className="telemetry-figure">292</strong>
              <span className="telemetry-sub">EN &amp; HI Mastered OGG</span>
            </div>
          </div>
        </motion.div>

        <div className="hero-horizon" aria-hidden="true">
          <svg className="hero-horizon-ripples" viewBox="0 0 600 180">
            <ellipse className="horizon-ring horizon-ring--outer" cx="300" cy="110" rx="220" ry="38" fill="none" stroke="#f2c26b" strokeOpacity="0.22" strokeWidth="1.2" />
            <ellipse className="horizon-ring horizon-ring--mid" cx="300" cy="110" rx="145" ry="24" fill="none" stroke="#f2c26b" strokeOpacity="0.34" strokeWidth="1.2" />
            <ellipse className="horizon-ring horizon-ring--inner" cx="300" cy="110" rx="74" ry="12" fill="none" stroke="#f6ebd5" strokeOpacity="0.35" strokeWidth="1" />
          </svg>
          <motion.svg
            className="hero-wave hero-wave--back"
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
            style={reduced ? undefined : { y: waveBackY }}
          >
            <path
              d="M0,48 C240,18 480,82 720,48 C960,14 1200,74 1440,40 L1440,160 L0,160 Z"
              fill="#321b11"
              fillOpacity="0.82"
            />
          </motion.svg>
          <motion.svg
            className="hero-wave hero-wave--mid"
            viewBox="0 0 1440 140"
            preserveAspectRatio="none"
            style={reduced ? undefined : { y: waveMidY }}
          >
            <path
              d="M0,66 C320,30 620,96 960,52 C1180,24 1320,56 1440,46 L1440,140 L0,140 Z"
              fill="#22120b"
              fillOpacity="0.92"
            />
          </motion.svg>
          <svg className="hero-wave hero-wave--front" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path
              d="M0,62 C360,98 760,28 1120,68 C1280,86 1380,68 1440,56 L1440,120 L0,120 Z"
              fill="#140b07"
            />
          </svg>
        </div>

        <div className="hero-bottom-cue">
          <motion.span
            className="hero-spark-hint"
            aria-hidden="true"
            style={reduced ? undefined : { opacity: cueOpacity }}
          >
            Tap the theatre to spark embers
          </motion.span>
          <motion.button
            type="button"
            className="hero-scroll-cue"
            aria-label="Stage below — scroll to interactive stage"
            style={reduced ? undefined : { opacity: cueOpacity, visibility: cueVisibility }}
            onClick={() => scrollTo("prototype-stage")}
          >
            <span className="hero-scroll-track" aria-hidden="true">
              <span className="hero-scroll-dot" />
            </span>
            <span>Stage below</span>
          </motion.button>
        </div>
      </section>

      <nav className="scroll-journey-rail" aria-label="Page chapters">
        {[
          { id: "top", label: "Jump to hero" },
          { id: "prototype-stage", label: "Jump to live stage" },
          { id: "prototype-modes", label: "Jump to sensory modes" },
          { id: "prototype-clarity", label: "Jump to plain language" },
          { id: "collection", label: "Jump to 3D collection" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className="scroll-journey-dot"
            aria-label={item.label}
            onClick={() => {
              if (item.id === "top") {
                window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
              } else {
                scrollTo(item.id);
              }
            }}
          />
        ))}
      </nav>

      <section className="manifesto-band" aria-label="Scroll manifesto">
        <div className="manifesto-inner">
          <span className="story-eyebrow">
            <HighlightWipe>PURE MOTION INQUIRY</HighlightWipe>
          </span>
          <h2 className="manifesto-display">
            <span>
              QUESTIONING <em className="manifesto-serif">every</em> SHADOW.
            </span>
            <span>
              ILLUMINATING <em className="manifesto-serif">every</em> MIND.
            </span>
          </h2>
          <div className="manifesto-emblem">
            <BrandMark className="manifesto-mark" animated />
            <OrbitalCrest className="manifesto-crest" />
          </div>
        </div>
      </section>

      <MonumentalNumeralBand />

      <section
        ref={prototypeSection}
        id="prototype-stage"
        className="story-band story-band--stage story-band--sticky"
        aria-label="Live stage prototype"
      >
        <div className="story-stage-sticky">
          <svg className="story-stage-arc" viewBox="0 0 1200 180" fill="none" aria-hidden="true">
            <motion.path
              d="M60 165 Q600 -30 1140 165"
              stroke="#f2c26b"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="6 8"
              style={reduced ? undefined : { pathLength: arcLength }}
            />
          </svg>
          <motion.div
            className="story-band-inner story-stage-layout"
            style={
              reduced
                ? undefined
                : {
                    y: protoY,
                    scale: protoScale,
                    rotateX: protoRotateX,
                    opacity: protoOpacity,
                    transformPerspective: 1200,
                  }
            }
          >
            <div className="story-stage-header">
              <span className="story-eyebrow">LIVE MOTION STAGE</span>
              <h2 className="story-heading story-heading--kinetic">
                IDEA <em className="manifesto-serif">in</em> MOTION
                <span className="cursor-bar" aria-hidden="true" />
              </h2>
              <div className="career-stat-grid" aria-label="Curriculum motion metrics">
                <div className="career-stat-item">
                  <span className="career-stat-label">WEBGL2 STAGES</span>
                  <div className="career-stat-value-wrap">
                    <strong className="career-stat-value">40</strong>
                    <span className="career-stat-brush" aria-hidden="true">60fps</span>
                  </div>
                </div>
                <div className="career-stat-item">
                  <span className="career-stat-label">GLOBAL THINKERS</span>
                  <div className="career-stat-value-wrap">
                    <strong className="career-stat-value">20</strong>
                    <span className="career-stat-brush" aria-hidden="true">2500y</span>
                  </div>
                </div>
                <div className="career-stat-item">
                  <span className="career-stat-label">SENSORY MODES</span>
                  <div className="career-stat-value-wrap">
                    <strong className="career-stat-value">03</strong>
                  </div>
                </div>
                <div className="career-stat-item">
                  <span className="career-stat-label">OGG TRACKS</span>
                  <div className="career-stat-value-wrap">
                    <strong className="career-stat-value">292</strong>
                    <span className="career-stat-brush" aria-hidden="true">EN·HI</span>
                  </div>
                </div>
              </div>
              <div className="story-beats" aria-label="Stage story beats">
                <motion.span
                  className="story-beats-fill"
                  aria-hidden="true"
                  style={reduced ? undefined : { scaleX: beatRailScale, transformOrigin: "0% 50%" }}
                />
                {["01 Observe", "02 Question", "03 Illuminate"].map((beat, idx) => (
                  <button
                    key={beat}
                    type="button"
                    className={scrollBeat === idx ? "story-beat active" : "story-beat"}
                    aria-pressed={scrollBeat === idx}
                    onClick={() => {
                      setScrollBeat(idx);
                      setSlider(idx === 0 ? 25 : idx === 1 ? 60 : 95);
                    }}
                  >
                    {beat}
                  </button>
                ))}
              </div>
            </div>

          <SpotlightCard className="showcase-card prototype-stage-card">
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
                        transition={
                          reduced
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 400, damping: 32 }
                        }
                      />
                    ) : null}
                    <span className="showcase-tab-label">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div ref={splitBox} className="showcase-split">
              <motion.div
                key={`stage-${active.id}`}
                className="showcase-stage"
                style={{ height: `${veilPercent}%` }}
                initial={reduced ? false : { opacity: 0.45, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="showcase-layer-tag">WHAT THE STAGE SHOWS</span>
                <Stage
                  key={active.id}
                  kind={active.kind}
                  target={target}
                  quick={slider !== null}
                  label={`${active.label}: ${active.hook}`}
                  onFrame={showReadout}
                />
              </motion.div>

              <div className="showcase-veil-bar" style={{ top: `${veilPercent}%` }}>
                <button
                  type="button"
                  className="showcase-veil-handle"
                  aria-label="Drag the shadow veil"
                  onPointerDown={onVeilPointerDown}
                  onPointerMove={onVeilPointerMove}
                  onPointerUp={onVeilPointerUp}
                  onPointerCancel={onVeilPointerUp}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setVeilPercent((p) => Math.max(44, p - 6));
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setVeilPercent((p) => Math.min(78, p + 6));
                    }
                  }}
                >
                  &#8597; Drag the shadow veil
                </button>
              </div>

              <div className="showcase-underlay" style={{ height: `${100 - veilPercent}%` }}>
                <span className="showcase-layer-tag showcase-layer-tag--under">
                  THE IDEA BENEATH
                </span>
                <p className="showcase-analogy-text">{active.analogy}</p>
              </div>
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
                  Open full lesson &#8594;
                </button>
              </div>
            </motion.div>
          </SpotlightCard>
          </motion.div>
        </div>
      </section>

      <ModesPrototypeSection address={address} />
      <ClarityPrototypeSection address={address} />
    </div>
  );
}

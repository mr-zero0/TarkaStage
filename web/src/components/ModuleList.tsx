import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type Address, buildAddress } from "../address";
import { getModules } from "../api/modules";
import {
  AlbumRail,
  type AlbumRailHandle,
  type AlbumRailItem,
} from "../reactbits/AlbumRail";
import { buildPhilosophyPoster } from "../reactbits/philosophyArt";
import { Magnet } from "../reactbits/Magnet";
import { SpotlightCard } from "../reactbits/SpotlightCard";
import { syncHomeSeo } from "../seo";
import { resyncGoogleTranslate } from "../translate";
import { navigate } from "../useAddress";
import { useRequest } from "../useRequest";
import { LanguageNote } from "./LessonHeader";
import { Link } from "./Link";
import { TraditionGlyph } from "./TraditionGlyph";

const CATEGORY_LABEL: Record<string, string> = {
  philosopher: "Philosopher",
  thought: "Thought experiment",
  school: "School",
};

function toCarouselItem(lesson: {
  id: string;
  slug: string;
  title: string;
  oneLineHook: string;
  tradition: string;
  category: string;
}): AlbumRailItem {
  return {
    src: buildPhilosophyPoster(lesson as Parameters<typeof buildPhilosophyPoster>[0]),
    alt: `${lesson.title} — ${lesson.oneLineHook}`,
    title: lesson.title,
    subtitle: `${lesson.tradition} · ${CATEGORY_LABEL[lesson.category] ?? lesson.category}`,
  };
}

export function ModuleList({ address }: { address: Address }) {
  const { lang } = address;
  const load = useCallback((signal: AbortSignal) => getModules(lang, signal), [lang]);
  const [request, retry] = useRequest(load);
  const [viewMode, setViewMode] = useState<"philosophies" | "philosophers">("philosophies");
  const [tradition, setTradition] = useState<string>("All");
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const carouselRef = useRef<AlbumRailHandle | null>(null);
  const collectionFlowRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: collectionFlowRef,
    offset: ["start end", "end start"],
  });
  const smoothFlow = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const stageY = useTransform(smoothFlow, [0, 0.28, 0.74, 1], [28, 0, 0, -20]);
  const stageOpacity = useTransform(smoothFlow, [0, 0.2, 0.8, 1], [0.55, 1, 1, 0.58]);
  const astrolabeRotate = useTransform(smoothFlow, [0, 1], [-18, 42]);
  const dockY = useTransform(smoothFlow, [0.05, 0.34, 0.82, 1], [24, 0, 0, -14]);
  const dockScale = useTransform(smoothFlow, [0.05, 0.34, 0.82, 1], [0.97, 1, 1, 0.98]);
  const dockOpacity = useTransform(smoothFlow, [0.05, 0.3, 0.84, 1], [0.58, 1, 1, 0.62]);

  const lessons = request.status === "ready" ? (request.data ?? []) : [];

  const philosopherLessons = useMemo(
    () => lessons.filter((lesson) => lesson.category === "philosopher"),
    [lessons],
  );
  const hasPhilosophers = philosopherLessons.length > 0;
  const activeView = hasPhilosophers ? viewMode : "philosophies";
  const pool = activeView === "philosophers" ? philosopherLessons : lessons;

  const traditions = useMemo(() => {
    const unique: string[] = [];
    for (const lesson of pool) {
      if (lesson.tradition && !unique.includes(lesson.tradition)) {
        unique.push(lesson.tradition);
      }
    }
    return unique.length > 1 ? ["All", ...unique] : [];
  }, [pool]);

  const activeTradition = traditions.includes(tradition) ? tradition : "All";
  const visible = useMemo(
    () =>
      activeTradition === "All"
        ? pool
        : pool.filter((lesson) => lesson.tradition === activeTradition),
    [pool, activeTradition],
  );

  const carouselItems = useMemo<AlbumRailItem[]>(
    () => visible.map(toCarouselItem),
    [visible],
  );

  const safeFocused = visible.length > 0 ? Math.min(focusedIndex, visible.length - 1) : 0;
  const focused = visible[safeFocused];

  useEffect(() => {
    resyncGoogleTranslate();
  }, [safeFocused, activeTradition, activeView]);

  useEffect(() => {
    if (lessons.length > 0) {
      syncHomeSeo(lessons);
    }
  }, [lessons]);

  const selectViewMode = (next: "philosophies" | "philosophers") => {
    setViewMode(next);
    setTradition("All");
    setFocusedIndex(0);
  };

  const selectTradition = (next: string) => {
    setTradition(next);
    setFocusedIndex(0);
    carouselRef.current?.goTo(0);
  };

  const handleCardSelect = (_item: AlbumRailItem, index: number) => {
    const chosen = visible[index];
    if (!chosen) return;
    navigate(buildAddress({ ...address, module: chosen.slug }));
  };

  return (
    <div ref={collectionFlowRef} className="collection-flow">
      {request.status === "loading" ? (
        <div className="skeleton" role="status" aria-label="Loading lessons">
          <span />
          <span />
          <span />
        </div>
      ) : request.status === "failed" ? (
        <div className="notice" role="alert">
          <p>The lessons did not load.</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : lessons.length === 0 ? (
        <p className="quiet">No lessons here yet.</p>
      ) : (
        <>
          <LanguageNote
            requested={lang}
            served={lessons.map((lesson) => lesson?.language ?? "")}
            about="list"
          />

          <div className="collection-controls">
            {hasPhilosophers ? (
              <div className="view-toggle" role="tablist" aria-label="Collection view">
                {(
                  [
                    { id: "philosophies", label: "Philosophies", count: lessons.length },
                    { id: "philosophers", label: "Philosophers", count: philosopherLessons.length },
                  ] as const
                ).map((tab) => {
                  const selected = activeView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={selected ? "view-toggle-btn active" : "view-toggle-btn"}
                      onClick={() => selectViewMode(tab.id)}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="collection-view-pill"
                          className="view-toggle-bg"
                          transition={
                            reduced
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 420, damping: 32 }
                          }
                        />
                      ) : null}
                      <span className="view-toggle-label">
                        {tab.label}
                        <span className="view-toggle-count">{tab.count}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {traditions.length > 1 ? (
              <div className="filter-bar" role="tablist" aria-label="Filter by tradition">
                {traditions.map((item) => {
                  const selected = item === activeTradition;
                  return (
                    <button
                      key={item}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={selected ? "filter-pill active" : "filter-pill"}
                      onClick={() => selectTradition(item)}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="tradition-pill"
                          className="filter-pill-bg"
                          transition={
                            reduced
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 400, damping: 32 }
                          }
                        />
                      ) : null}
                      <span className="filter-pill-label">{item}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <motion.div
            key={activeView}
            className="carousel-section"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="carousel-stage-shell"
              style={reduced ? undefined : { y: stageY, opacity: stageOpacity }}
            >
          <div className="carousel-stage-art" aria-hidden="true">
            <svg viewBox="0 0 1400 720" preserveAspectRatio="xMidYMid slice">
              <defs>
                <radialGradient id="stageDome" cx="0.5" cy="0.34" r="0.62">
                  <stop offset="0%" stopColor="#f2c26b" stopOpacity="0.24" />
                  <stop offset="46%" stopColor="#a63a2b" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#140b07" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="stageFloor" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0%" stopColor="#f2c26b" stopOpacity="0.28" />
                  <stop offset="58%" stopColor="#a63a2b" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#140b07" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="stageBeam" x1="0.5" y1="0" x2="0.5" y2="1">
                  <stop offset="0%" stopColor="#f6ebd5" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#f2c26b" stopOpacity="0" />
                </linearGradient>
              </defs>

              <rect width="1400" height="720" fill="url(#stageDome)" />

              {/* Proscenium theatrical light shafts */}
              <polygon points="700,-40 310,690 1090,690" fill="url(#stageBeam)" />
              <polygon points="700,-40 120,690 380,690" fill="#f2c26b" fillOpacity="0.045" />
              <polygon points="700,-40 1020,690 1280,690" fill="#a63a2b" fillOpacity="0.06" />

              {/* Slow-turning celestial astrolabe ring driven by scroll depth */}
              <motion.g
                style={
                  reduced
                    ? { transformOrigin: "700px 305px" }
                    : { transformOrigin: "700px 305px", rotate: astrolabeRotate }
                }
              >
                <circle
                  cx="700"
                  cy="305"
                  r="435"
                  fill="none"
                  stroke="#f2c26b"
                  strokeOpacity="0.14"
                  strokeWidth="1.5"
                  strokeDasharray="6 14"
                />
                <circle
                  cx="700"
                  cy="305"
                  r="330"
                  fill="none"
                  stroke="#f6ebd5"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                  strokeDasharray="2 18"
                />
                <circle cx="700" cy="-130" r="4" fill="#f2c26b" fillOpacity="0.4" />
                <circle cx="700" cy="740" r="4" fill="#f2c26b" fillOpacity="0.4" />
                <circle cx="265" cy="305" r="4" fill="#a63a2b" fillOpacity="0.55" />
                <circle cx="1135" cy="305" r="4" fill="#a63a2b" fillOpacity="0.55" />
              </motion.g>

              {/* Left and right architectural proscenium colonnade silhouettes */}
              <g fill="#120906" fillOpacity="0.72" stroke="#f2c26b" strokeOpacity="0.12" strokeWidth="1">
                <path d="M0 0 H175 Q115 360 155 720 H0 Z" />
                <path d="M1400 0 H1225 Q1285 360 1245 720 H1400 Z" />
                <line x1="72" y1="60" x2="72" y2="660" />
                <line x1="112" y1="90" x2="112" y2="630" />
                <line x1="1328" y1="60" x2="1328" y2="660" />
                <line x1="1288" y1="90" x2="1288" y2="630" />
              </g>

              {/* Perspective elliptical shadow stage floor */}
              <ellipse cx="700" cy="545" rx="540" ry="128" fill="url(#stageFloor)" />
              <ellipse
                cx="700"
                cy="538"
                rx="465"
                ry="88"
                fill="none"
                stroke="#f2c26b"
                strokeOpacity="0.2"
                strokeWidth="1.2"
              />
              <ellipse
                cx="700"
                cy="538"
                rx="325"
                ry="56"
                fill="none"
                stroke="#a63a2b"
                strokeOpacity="0.24"
                strokeWidth="1.2"
              />

              {/* Atmospheric amber star motes across stage flanks */}
              <g className="stage-star-motes" fill="#f6ebd5" fillOpacity="0.4">
                <circle cx="235" cy="145" r="2.2" />
                <circle cx="315" cy="245" r="1.6" />
                <circle cx="205" cy="420" r="2" />
                <circle cx="1165" cy="155" r="2.2" />
                <circle cx="1095" cy="260" r="1.6" />
                <circle cx="1195" cy="410" r="2" />
              </g>
            </svg>
          </div>

              <AlbumRail
                ref={carouselRef}
                className="philosophy-carousel"
                items={carouselItems}
                aspect={0.8125}
                size={0.64}
                spread={0.58}
                stack={0.5}
                fan={6}
                turn={22}
                depth={0.5}
                visible={3}
                radius={14}
                dim={0.45}
                shadow={0.65}
                vinyl
                vinylColor="#170d08"
                accentColor="auto"
                rpm={33}
                autoplay
                interval={4}
                pauseOnHover
                loop
                draggable
                wheel
                captions
                controls
                backgroundColor="transparent"
                dpr={2}
                ariaLabel={
                  activeView === "philosophers"
                    ? "Philosopher album rail. Scroll, drag or use the arrow keys to browse. Press Enter to open the focused thinker."
                    : "Philosophy album rail. Scroll, drag or use the arrow keys to browse. Press Enter to open the focused stage."
                }
                onIndexChange={setFocusedIndex}
                onSelect={handleCardSelect}
              />
            </motion.div>

            <motion.div
              className="carousel-dock-flow"
              style={reduced ? undefined : { y: dockY, scale: dockScale, opacity: dockOpacity }}
            >
              {focused ? (
                <SpotlightCard className="carousel-dock">
                  <div className="carousel-dock-inner" lang={focused.language || "en"}>
                    <div className="carousel-nav">
                      <button
                        type="button"
                        className="carousel-step"
                        aria-label={
                          activeView === "philosophers"
                            ? "Previous philosopher"
                            : "Previous philosophy"
                        }
                        disabled={visible.length <= 1}
                        onClick={() => carouselRef.current?.previous()}
                      >
                        &#8592;
                      </button>
                      <button
                        type="button"
                        className="carousel-step"
                        aria-label={
                          activeView === "philosophers" ? "Next philosopher" : "Next philosophy"
                        }
                        disabled={visible.length <= 1}
                        onClick={() => carouselRef.current?.next()}
                      >
                        &#8594;
                      </button>
                    </div>

                    <motion.div
                      key={focused.id}
                      className="carousel-dock-copy"
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                      }
                    >
                      <div className="carousel-dock-meta">
                        <TraditionGlyph kind={focused.tradition} />
                        <span>
                          {activeView === "philosophers"
                            ? `${focused.tradition} Philosopher · ${safeFocused + 1} of ${visible.length}`
                            : `${focused.tradition} · ${CATEGORY_LABEL[focused.category] ?? focused.category} · ${safeFocused + 1} of ${visible.length}`}
                        </span>
                      </div>
                      <strong className="carousel-dock-title">{focused.title}</strong>
                      <p className="carousel-dock-hook">{focused.oneLineHook}</p>
                    </motion.div>

                    <Magnet strength={0.22}>
                      <Link
                        href={buildAddress({ ...address, module: focused.slug })}
                        className="carousel-enter"
                      >
                        {activeView === "philosophers" ? "Explore thinker" : "Open stage"} &#8594;
                      </Link>
                    </Magnet>
                  </div>
                </SpotlightCard>
              ) : null}

              <ul
                className="lessons lessons--rail"
                aria-label={
                  activeView === "philosophers" ? "Philosophers index" : "Philosophies index"
                }
              >
                {visible.map((lesson, index) => (
                  <li
                    key={lesson.id}
                    lang={lesson.language || "en"}
                    className={index === safeFocused ? "lesson-card is-active" : "lesson-card"}
                    onMouseEnter={() => carouselRef.current?.goTo(index)}
                    onFocus={() => carouselRef.current?.goTo(index)}
                  >
                    <Link href={buildAddress({ ...address, module: lesson.slug })}>
                      <TraditionGlyph kind={lesson.tradition} />
                      <span className="lesson-title">{lesson.title}</span>
                      <span className="lesson-hook carousel-sr-hook">{lesson.oneLineHook}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        </>
      )}
    </div>
  );
}

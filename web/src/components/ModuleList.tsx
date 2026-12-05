import { motion, useReducedMotion } from "motion/react";
import { useCallback, useMemo, useState } from "react";

import { type Address, buildAddress } from "../address";
import { getModules } from "../api/modules";
import { SpotlightCard } from "../reactbits/SpotlightCard";
import { useRequest } from "../useRequest";
import { LanguageNote } from "./LessonHeader";
import { Link } from "./Link";
import { TraditionGlyph } from "./TraditionGlyph";

const CATEGORY_LABEL: Record<string, string> = {
  philosopher: "Philosopher",
  thought: "Thought experiment",
  school: "School",
};

export function ModuleList({ address }: { address: Address }) {
  const { lang } = address;
  const load = useCallback((signal: AbortSignal) => getModules(lang, signal), [lang]);
  const [request, retry] = useRequest(load);
  const [tradition, setTradition] = useState<string>("All");
  const reduced = useReducedMotion();
  const hasObserver = typeof IntersectionObserver === "function";

  const lessons = request.status === "ready" ? (request.data ?? []) : [];

  const traditions = useMemo(() => {
    const unique: string[] = [];
    for (const lesson of lessons) {
      if (lesson.tradition && !unique.includes(lesson.tradition)) {
        unique.push(lesson.tradition);
      }
    }
    return unique.length > 1 ? ["All", ...unique] : [];
  }, [lessons]);

  const activeTradition = traditions.includes(tradition) ? tradition : "All";
  const visible =
    activeTradition === "All"
      ? lessons
      : lessons.filter((lesson) => lesson.tradition === activeTradition);

  if (request.status === "loading") {
    return (
      <div className="skeleton" role="status" aria-label="Loading lessons">
        <span />
        <span />
        <span />
      </div>
    );
  }

  if (request.status === "failed") {
    return (
      <div className="notice" role="alert">
        <p>The lessons did not load.</p>
        <button type="button" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (lessons.length === 0) {
    return <p className="quiet">No lessons here yet.</p>;
  }

  return (
    <>
      <LanguageNote
        requested={lang}
        served={lessons.map((lesson) => lesson?.language ?? "")}
        about="list"
      />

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
                onClick={() => setTradition(item)}
              >
                {selected ? (
                  <motion.span
                    layoutId="tradition-pill"
                    className="filter-pill-bg"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                ) : null}
                <span className="filter-pill-label">{item}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <ul className="lessons">
        {visible.map((lesson, index) => (
          <motion.li
            key={lesson.id}
            layout={!reduced}
            lang={lesson.language || "en"}
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
            whileInView={hasObserver ? { opacity: 1, y: 0, scale: 1 } : undefined}
            animate={hasObserver ? undefined : { opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    layout: { type: "spring", stiffness: 320, damping: 28 },
                    duration: 0.34,
                    delay: Math.min((index % 3) * 0.06, 0.18),
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
          >
            <SpotlightCard className="lesson-card">
              <Link href={buildAddress({ ...address, module: lesson.slug })}>
                <div className="lesson-top">
                  <span className="lesson-meta">
                    {lesson.tradition} · {CATEGORY_LABEL[lesson.category] ?? lesson.category}
                  </span>
                  <TraditionGlyph kind={lesson.tradition} />
                </div>
                <span className="lesson-title">{lesson.title}</span>
                <span className="lesson-hook">{lesson.oneLineHook}</span>
                <span className="lesson-cta" aria-hidden="true">
                  Enter stage
                </span>
              </Link>
            </SpotlightCard>
          </motion.li>
        ))}
      </ul>
    </>
  );
}

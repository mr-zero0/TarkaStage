import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState } from "react";

import type { Lesson } from "../api/modules";
import { resyncGoogleTranslate } from "../translate";

const DEEPER_HEADINGS: Record<string, { notes: string; timeline: string; sources: string }> = {
  en: {
    notes: "Study note",
    timeline: "Historical timeline",
    sources: "Primary sources",
  },
  hi: {
    notes: "अध्ययन टिप्पणी",
    timeline: "ऐतिहासिक समयरेखा",
    sources: "मूल स्रोत",
  },
};

/**
 * FR-3.3: Scholarly sources, historical timelines, and deeper notes stay hidden behind
 * a subtle toggle until the reader explicitly opens them.
 */
export function GoDeeper({ lesson }: { lesson: Lesson }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const reduced = useReducedMotion();

  const sources = lesson.sources ?? [];
  const timeline = lesson.timeline ?? [];
  const notes = lesson.deeperNotes;
  const hasContent = Boolean(notes || sources.length > 0 || timeline.length > 0);
  const language = lesson.language || "en";
  const headings = Object.hasOwn(DEEPER_HEADINGS, language)
    ? DEEPER_HEADINGS[language]
    : DEEPER_HEADINGS.en;

  useEffect(() => {
    setOpen(false);
  }, [lesson.slug]);

  useEffect(() => {
    if (open) {
      resyncGoogleTranslate();
    }
  }, [open, lesson.slug]);

  if (!hasContent) {
    return null;
  }

  return (
    <div className="deeper" lang="en">
      <button
        type="button"
        className="deeper-toggle quiet-button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((was) => !was)}
      >
        <span>Go Deeper</span>
        <span className={open ? "deeper-caret open" : "deeper-caret"} aria-hidden="true">
          ▾
        </span>
      </button>

      {open ? (
        <motion.section
          id={panelId}
          className="deeper-panel"
          aria-label="Go Deeper"
          lang={lesson.language || "en"}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {notes ? (
            <div className="deeper-group">
              <h2>{headings.notes}</h2>
              <p>{notes}</p>
            </div>
          ) : null}

          {timeline.length > 0 ? (
            <div className="deeper-group">
              <h2>{headings.timeline}</h2>
              <ul className="deeper-list">
                {timeline.map((entry, index) => (
                  <li key={`${entry.period}-${index}`}>
                    <strong>{entry.period}</strong> — {entry.event}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {sources.length > 0 ? (
            <div className="deeper-group">
              <h2>{headings.sources}</h2>
              <ul className="deeper-list">
                {sources.map((source, index) => {
                  const meta = [source.author, source.period].filter(Boolean).join(", ");
                  return (
                    <li key={`${source.work}-${index}`}>
                      <strong>{source.work}</strong>
                      {meta ? ` (${meta})` : ""}
                      {source.note ? ` — ${source.note}` : ""}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </motion.section>
      ) : null}
    </div>
  );
}

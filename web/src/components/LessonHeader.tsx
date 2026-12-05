import { motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";

import type { Lesson } from "../api/modules";
import { resyncGoogleTranslate } from "../translate";
import { GoDeeper } from "./GoDeeper";
import { Link } from "./Link";

/** A language's English name, for a sentence written in English. */
function englishName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

interface LanguageNoteProps {
  /** The language the reader asked for. */
  requested: string;
  /** The languages the text on screen is actually in. */
  served: string[];
  /** What the note is about: one lesson, or the list of lessons. */
  about: "lesson" | "list";
}

const LANGUAGE_NOTE_COPY: Record<string, { lesson: string; list: string }> = {
  hi: {
    lesson: "यह पाठ अभी हिन्दी में उपलब्ध नहीं है। इसे अंग्रेज़ी में दिखाया जा रहा है।",
    list: "जो पाठ अभी हिन्दी में उपलब्ध नहीं हैं, वे अंग्रेज़ी में दिखाए गए हैं।",
  },
};

/** One line that says English is shown because the asked-for language has no text yet. */
export function LanguageNote({ requested, served, about }: LanguageNoteProps) {
  if (!requested || served.every((language) => !language || language === requested)) {
    return null;
  }
  if (Object.hasOwn(LANGUAGE_NOTE_COPY, requested)) {
    return (
      <p className="language-note" role="note" lang={requested}>
        {LANGUAGE_NOTE_COPY[requested][about]}
      </p>
    );
  }
  const name = englishName(requested);
  return (
    <p className="language-note" role="note" lang="en">
      {about === "lesson"
        ? `This lesson is not in ${name} yet. It is shown in English.`
        : `Lessons that are not in ${name} yet are shown in English.`}
    </p>
  );
}

/** A lesson without a stage: its title, hook and analogy as plain text. */
export function LessonHeader({ lesson, listAddress }: { lesson: Lesson; listAddress: string }) {
  const language = lesson?.language || "en";
  const reduced = useReducedMotion();

  useEffect(() => {
    resyncGoogleTranslate();
  }, [lesson?.slug]);

  return (
    <article className="lesson">
      <Link className="back" href={listAddress}>
        All lessons
      </Link>
      <motion.div
        lang={language}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {lesson?.tradition ? (
          <p className="opening-meta">
            {lesson.tradition}
            {lesson.category ? ` · ${lesson.category}` : ""}
          </p>
        ) : null}
        <h1>{lesson?.title ?? ""}</h1>
        <motion.p className="hook">{lesson?.oneLineHook ?? ""}</motion.p>
        <p className="analogy">{lesson?.everydayAnalogy ?? ""}</p>
      </motion.div>
      <LanguageNote
        requested={lesson?.requestedLanguage ?? ""}
        served={[lesson?.language ?? ""]}
        about="lesson"
      />
      {lesson ? <GoDeeper lesson={lesson} /> : null}
    </article>
  );
}

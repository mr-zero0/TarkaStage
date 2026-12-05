import type { Lesson } from "../api/modules";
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

/** One line that says English is shown because the asked-for language has no text yet. */
export function LanguageNote({ requested, served, about }: LanguageNoteProps) {
  if (!requested || served.every((language) => !language || language === requested)) {
    return null;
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
  return (
    <article className="lesson">
      <Link className="back" href={listAddress}>
        All lessons
      </Link>
      <div lang={language}>
        <h1>{lesson?.title ?? ""}</h1>
        <p className="hook">{lesson?.oneLineHook ?? ""}</p>
        <p className="analogy">{lesson?.everydayAnalogy ?? ""}</p>
      </div>
      <LanguageNote
        requested={lesson?.requestedLanguage ?? ""}
        served={[lesson?.language ?? ""]}
        about="lesson"
      />
    </article>
  );
}

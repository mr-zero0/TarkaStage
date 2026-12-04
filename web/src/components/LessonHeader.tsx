import type { Lesson } from "../api/modules";

/** A lesson without a stage: shown until that lesson's visuals are built. */
export function LessonHeader({ lesson, listAddress }: { lesson: Lesson; listAddress: string }) {
  return (
    <article className="lesson">
      <a className="back" href={listAddress}>
        All lessons
      </a>
      <h1>{lesson?.title ?? ""}</h1>
      <p className="hook">{lesson?.oneLineHook ?? ""}</p>
      <p className="analogy">{lesson?.everydayAnalogy ?? ""}</p>
    </article>
  );
}

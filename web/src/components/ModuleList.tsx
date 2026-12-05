import { useCallback } from "react";

import { type Address, buildAddress } from "../address";
import { getModules } from "../api/modules";
import { useRequest } from "../useRequest";
import { LanguageNote } from "./LessonHeader";
import { Link } from "./Link";

export function ModuleList({ address }: { address: Address }) {
  const { lang } = address;
  const load = useCallback((signal: AbortSignal) => getModules(lang, signal), [lang]);
  const [request, retry] = useRequest(load);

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

  const lessons = request.data ?? [];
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
      <ul className="lessons">
        {lessons.map((lesson) => (
          <li key={lesson.id} lang={lesson.language || "en"}>
            <Link href={buildAddress({ ...address, module: lesson.slug })}>
              <span className="lesson-title">{lesson.title}</span>
              <span className="lesson-hook">{lesson.oneLineHook}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

import { useCallback } from "react";

import { type Address, buildAddress } from "../address";
import { ApiError, getModule } from "../api/modules";
import { useRequest } from "../useRequest";

export function LessonHeader({ address }: { address: Address & { module: string } }) {
  const { module, mode, lang } = address;
  const load = useCallback(
    (signal: AbortSignal) => getModule(module, mode, lang, signal),
    [module, mode, lang],
  );
  const [request, retry] = useRequest(load);
  const listAddress = buildAddress({ ...address, module: null });

  if (request.status === "loading") {
    return (
      <div className="skeleton" role="status" aria-label="Loading lesson">
        <span />
        <span />
      </div>
    );
  }

  if (request.status === "failed") {
    const missing = request.error instanceof ApiError && request.error.status === 404;
    return (
      <div className="notice" role="alert">
        <p>{missing ? "This lesson does not exist." : "The lesson did not load."}</p>
        {missing ? (
          <a href={listAddress}>See all lessons</a>
        ) : (
          <button type="button" onClick={retry}>
            Try again
          </button>
        )}
      </div>
    );
  }

  const lesson = request.data;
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

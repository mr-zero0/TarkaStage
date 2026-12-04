import { useCallback } from "react";

import { type Address, buildAddress } from "../address";
import { ApiError, getModule } from "../api/modules";
import { useRequest } from "../useRequest";
import { LessonHeader } from "./LessonHeader";
import { Theatre } from "./Theatre";

/** The visual kinds the stage can draw so far. */
const STAGED = new Set(["ship"]);

export function Lesson({ address }: { address: Address & { module: string } }) {
  const { module, mode, lang } = address;
  const load = useCallback(
    (signal: AbortSignal) => getModule(module, mode, lang, signal),
    [module, mode, lang],
  );
  const [request, retry] = useRequest(load);
  const listAddress = buildAddress({ ...address, module: null, scene: null });

  if (request.status === "loading") {
    return (
      <main className="page">
        <div className="skeleton" role="status" aria-label="Loading lesson">
          <span />
          <span />
        </div>
      </main>
    );
  }

  if (request.status === "failed") {
    const missing = request.error instanceof ApiError && request.error.status === 404;
    return (
      <main className="page">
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
      </main>
    );
  }

  const lesson = request.data;
  const scenes = lesson?.coreSteps ?? [];
  const staged = scenes.length > 0 && scenes.every((scene) => STAGED.has(scene?.visual?.kind));

  return staged ? (
    <Theatre lesson={lesson} scenes={scenes} address={address} listAddress={listAddress} />
  ) : (
    <main className="page">
      <LessonHeader lesson={lesson} listAddress={listAddress} />
    </main>
  );
}

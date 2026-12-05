import { useCallback } from "react";

import { type Address, buildAddress } from "../address";
import { ApiError, getModule } from "../api/modules";
import { sceneFor } from "../stage/scenes";
import { useRequest } from "../useRequest";
import { LessonHeader } from "./LessonHeader";
import { Link } from "./Link";
import { Theatre } from "./Theatre";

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
            <Link href={listAddress}>See all lessons</Link>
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
  // One stage per lesson: every scene must be of the same kind, and that kind must be built.
  const kindName = scenes[0]?.visual?.kind;
  const kind = scenes.every((scene) => scene?.visual?.kind === kindName)
    ? sceneFor(kindName)
    : undefined;

  return kind ? (
    <Theatre
      lesson={lesson}
      scenes={scenes}
      kind={kind}
      address={address}
      listAddress={listAddress}
    />
  ) : (
    <main className="page">
      <LessonHeader lesson={lesson} listAddress={listAddress} />
    </main>
  );
}

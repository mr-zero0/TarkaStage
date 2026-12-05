import { type ReactNode, useCallback, useEffect, useRef } from "react";

import { type Address, buildAddress } from "../address";
import { ApiError, getModule } from "../api/modules";
import { LessonBackdrop } from "../reactbits/LessonBackdrop";
import { syncLessonSeo } from "../seo";
import { sceneFor } from "../stage/scenes";
import { useArrivalFocus } from "../useKeepFocus";
import { useRequest } from "../useRequest";
import { LessonHeader } from "./LessonHeader";
import { Link } from "./Link";
import { Listening } from "./Listening";
import { Theatre } from "./Theatre";

/** A lesson page without a stage. Reached without a reload, it takes the keyboard focus. */
function Page({ name, children }: { name: string; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  useArrivalFocus(main);
  return (
    <main className="page" ref={main} tabIndex={-1} aria-label={name}>
      {children}
    </main>
  );
}

export function Lesson({ address }: { address: Address & { module: string } }) {
  const { module, mode, lang } = address;
  const load = useCallback(
    (signal: AbortSignal) => getModule(module, mode, lang, signal),
    [module, mode, lang],
  );
  const [request, retry] = useRequest(load);
  const listAddress = buildAddress({ ...address, module: null, scene: null });

  const lesson = request.status === "ready" ? request.data : undefined;

  useEffect(() => {
    if (lesson) {
      syncLessonSeo(lesson);
    }
  }, [lesson]);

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
      <Page name="Lesson">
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
      </Page>
    );
  }

  if (!lesson) {
    return null;
  }
  const scenes = lesson?.coreSteps ?? [];
  // The server says what the reader's mode allows. An answer that does not say allows pictures.
  const pictures = lesson?.allows?.visuals ?? true;
  // A mode without pictures is listened to, or read part by part where there is no sound yet.
  if (!pictures) {
    return (
      <Listening lesson={lesson} scenes={scenes} address={address} listAddress={listAddress} />
    );
  }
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
    <Page name={lesson?.title || "Lesson"}>
      <LessonBackdrop slug={lesson.slug || module} className="lesson-page-backdrop" opacity={0.72} />
      <LessonHeader lesson={lesson} listAddress={listAddress} />
    </Page>
  );
}

import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { type Address, buildAddress } from "../address";
import type { Lesson, Scene } from "../api/modules";
import BlurText from "../reactbits/BlurText";
import { Stage } from "../stage/Stage";
import type { StageFrame } from "../stage/motion";
import type { AnyScene } from "../stage/scenes";
import { useArrivalFocus, useKeepFocus } from "../useKeepFocus";
import { Answers, challengePicture } from "./Challenge";
import { LanguageNote } from "./LessonHeader";
import { Link } from "./Link";

interface TheatreProps {
  lesson: Lesson;
  scenes: Scene[];
  /** The drawing rules shared by every scene of this lesson. */
  kind: AnyScene;
  address: Address & { module: string };
  listAddress: string;
}

/** The full-screen lesson: the lit stage above, the scene's card and controls on the dark band. */
export function Theatre({ lesson, scenes, kind, address, listAddress }: TheatreProps) {
  const challenge = lesson.interactiveChallenge;
  // Only a question with answers to pick gets a step of its own, after the last scene.
  const answers = challenge?.options ?? [];
  const questionStep = challenge && answers.length > 0 ? scenes.length : null;
  const lastStep = questionStep ?? scenes.length - 1;

  // -1 is the lesson's opening; then one step per scene; then the closing question.
  const [step, setStep] = useState(() =>
    questionStep !== null && address.challenge
      ? questionStep
      : scenes.findIndex((scene) => scene.id === address.scene),
  );
  const [slider, setSlider] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const cardId = useId();
  const count = useRef<HTMLOutputElement>(null);
  const page = useRef<HTMLElement>(null);
  const wordsBlock = useRef<HTMLDivElement>(null);
  // Reached without a reload, the lesson takes the focus. When a step removes the button that
  // held it (Next at the last step, Back at the first), the focus moves to the new words.
  useArrivalFocus(page);
  useKeepFocus(wordsBlock, step);

  const scene = step >= 0 && step < scenes.length ? scenes[step] : null;
  const asking = challenge && step === questionStep ? challenge : null;
  const parameter = scene?.parameter;
  const words = asking
    ? (answers.find((answer) => answer.id === picked)?.feedback ?? asking.prompt)
    : scene?.text;

  const go = useCallback(
    (next: number) => {
      setStep(next);
      setSlider(null);
      setPicked(null);
      window.history.replaceState(
        null,
        "",
        buildAddress({
          ...address,
          scene: next >= 0 && next < scenes.length ? scenes[next].id : null,
          challenge: next === scenes.length,
        }),
      );
    },
    [scenes, address],
  );

  // Wired as the page is drawn, not a moment after, so a key pressed at once is not lost.
  useLayoutEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The slider uses the arrow keys itself.
      if (event.target instanceof HTMLInputElement) {
        return;
      }
      if (event.key === "ArrowRight" && step < lastStep) {
        go(step + 1);
      } else if (event.key === "ArrowLeft" && step >= 0) {
        go(step - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, step, lastStep]);

  const picture = asking ? challengePicture(scenes, asking, picked) : scene?.visual;
  const target = useMemo(
    () => kind.target(picture ? picture.params : null, slider),
    [kind, picture, slider],
  );

  const limit = parameter?.max ?? 0;
  const format = useMemo(
    () => ({
      numbers: new Intl.NumberFormat(lesson.language),
      percent: new Intl.NumberFormat(lesson.language, { style: "percent" }),
      max: limit,
    }),
    [lesson.language, limit],
  );
  // The readout is written directly, not through React state, so it can roll with every frame.
  const showReadout = useCallback(
    (frame: StageFrame) => {
      if (count.current) {
        count.current.textContent = kind.readout(frame, format);
      }
    },
    [kind, format],
  );
  useLayoutEffect(() => showReadout(target), [showReadout, target]);

  return (
    <main className="theatre" ref={page} tabIndex={-1} aria-label={lesson.title}>
      <div className="cloth">
        <Stage
          kind={kind}
          target={target}
          quick={slider !== null}
          label={words ?? lesson.title}
          onFrame={showReadout}
        />
        <Link className="pill" href={listAddress}>
          All lessons
        </Link>
      </div>

      {/* The lesson's words are in its own language; the buttons below them are English. */}
      <div className="band" lang={lesson.language || "en"}>
        {words !== undefined ? (
          // The card is a live region: each new card, and a picked answer's feedback, is read out.
          <div
            id={cardId}
            ref={wordsBlock}
            tabIndex={-1}
            className={asking ? "card asking" : "card"}
            data-role="card"
            aria-live="polite"
          >
            <BlurText
              // No scene id can hold a question mark, so the two kinds of key cannot clash.
              key={asking ? `?${picked ?? ""}` : scene?.id}
              text={words}
              trigger="load"
              direction="bottom"
              delay={55}
              stepDuration={0.28}
              blur={8}
              distance={12}
              className="card-text"
            />
          </div>
        ) : (
          <div className="opening" ref={wordsBlock} tabIndex={-1}>
            <h1>{lesson.title}</h1>
            <p className="hook">{lesson.oneLineHook}</p>
            <p className="analogy">{lesson.everydayAnalogy}</p>
            <LanguageNote
              requested={lesson.requestedLanguage ?? ""}
              served={[lesson.language ?? ""]}
              about="lesson"
            />
          </div>
        )}

        {parameter ? (
          <div className="scrub">
            <input
              type="range"
              min={parameter.min}
              max={parameter.max}
              step={parameter.step}
              value={slider ?? parameter.default}
              aria-labelledby={cardId}
              onChange={(event) => setSlider(Number(event.target.value))}
            />
            <output ref={count} />
          </div>
        ) : null}

        {asking ? (
          <Answers prompt={asking.prompt} answers={answers} picked={picked} onPick={setPicked} />
        ) : null}

        <div className="steps" lang="en">
          <div className="dots" aria-hidden="true">
            {Array.from({ length: lastStep + 1 }, (_value, position) => (
              <span key={position} className={position === step ? "on" : undefined} />
            ))}
          </div>
          <div className="moves">
            {step >= 0 ? (
              <button type="button" className="quiet-button" onClick={() => go(step - 1)}>
                Back
              </button>
            ) : null}
            {step < lastStep ? (
              <button type="button" onClick={() => go(step + 1)}>
                {step < 0 ? "Begin" : "Next"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

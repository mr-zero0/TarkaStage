import { motion, useReducedMotion } from "motion/react";
import { type PointerEvent, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { type Address, buildAddress } from "../address";
import type { Lesson, Scene } from "../api/modules";
import { LessonBackdrop } from "../reactbits/LessonBackdrop";
import { Stage } from "../stage/Stage";
import type { StageFrame } from "../stage/motion";
import type { AnyScene } from "../stage/scenes";
import { type Soundscape, createSoundscape } from "../stage/soundscape";
import { resyncGoogleTranslate } from "../translate";
import { useArrivalFocus, useKeepFocus } from "../useKeepFocus";
import { Answers, challengePicture } from "./Challenge";
import { GoDeeper } from "./GoDeeper";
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
  const canSound = address.mode !== "no_audio" && Boolean(lesson.allows?.audio);
  const [soundOn, setSoundOn] = useState(false);
  const activeSound = canSound && soundOn;
  const cardId = useId();
  const count = useRef<HTMLOutputElement>(null);
  const page = useRef<HTMLElement>(null);
  const wordsBlock = useRef<HTMLDivElement>(null);
  const voiceAudio = useRef<HTMLAudioElement>(null);
  const scape = useRef<Soundscape | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const reduced = useReducedMotion();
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
      if (activeSound) {
        scape.current?.playCue("step");
      }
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
    [scenes, address, activeSound],
  );

  useLayoutEffect(() => {
    if (!canSound && soundOn) {
      setSoundOn(false);
    }
  }, [canSound, soundOn]);

  useLayoutEffect(() => {
    if (!activeSound) {
      scape.current?.stopAll();
      scape.current = null;
      return undefined;
    }
    if (!scape.current) {
      scape.current = createSoundscape();
    }
    return () => {
      scape.current?.stopAll();
      scape.current = null;
    };
  }, [activeSound]);

  const voiceSrc = activeSound ? scene?.audio : undefined;
  useLayoutEffect(() => {
    const element = voiceAudio.current;
    if (!element || !voiceSrc) {
      return undefined;
    }
    element.src = voiceSrc;
    element.play().catch(() => {});
    return () => {
      element.pause();
      element.removeAttribute("src");
      element.load();
    };
  }, [voiceSrc]);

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

  useEffect(() => {
    resyncGoogleTranslate();
  }, [lesson.slug, step, picked]);

  const onClothPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button")) {
      swipeStart.current = null;
      return;
    }
    swipeStart.current = { x: event.clientX, y: event.clientY };
  };

  const onClothPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) {
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) {
      return;
    }
    if (dx < 0 && step < lastStep) {
      go(step + 1);
    } else if (dx > 0 && step >= 0) {
      go(step - 1);
    }
  };

  return (
    <main className="theatre" ref={page} tabIndex={-1} aria-label={lesson.title}>
      <LessonBackdrop
        slug={lesson.slug}
        className="theatre-backdrop"
        energy={slider !== null || picked !== null ? 0.85 : 0.45}
        opacity={0.78}
      />
      <div
        className="cloth"
        onPointerDown={onClothPointerDown}
        onPointerUp={onClothPointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
      >
        <Stage
          kind={kind}
          target={target}
          quick={slider !== null}
          label={words ?? lesson.title}
          onFrame={showReadout}
        />
        <div className="cloth-actions">
          <Link className="pill" href={listAddress}>
            All lessons
          </Link>
          {canSound ? (
            <motion.button
              type="button"
              className={soundOn ? "pill sound-pill on" : "pill sound-pill"}
              aria-pressed={soundOn}
              whileHover={reduced ? undefined : { y: -1, scale: 1.02 }}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={{ type: "spring", stiffness: 380, damping: 24 }}
              onClick={() => setSoundOn((was) => !was)}
            >
              {soundOn ? "Sound on" : "Sound off"}
            </motion.button>
          ) : null}
        </div>
        {activeSound ? <audio ref={voiceAudio} preload="none" /> : null}
      </div>

      {/* The lesson's words are in its own language; the buttons below them are English. */}
      <div className="band" lang={lesson.language || "en"}>
        <div className="band-rail" aria-hidden="true">
          <motion.div
            className="band-rail-fill"
            initial={false}
            animate={{ scaleX: step < 0 ? 0 : (step + 1) / (lastStep + 1) }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 26 }}
          />
        </div>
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
            <motion.p
              key={asking ? `?${picked ?? ""}` : scene?.id}
              className="card-text"
              initial={reduced ? false : { opacity: 0, y: 10, scale: 0.992 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={reduced ? { duration: 0 } : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              {words}
            </motion.p>
          </div>
        ) : (
          <motion.div
            className="opening"
            ref={wordsBlock}
            tabIndex={-1}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {lesson.tradition ? (
              <p className="opening-meta">
                {lesson.tradition}
                {lesson.category ? ` · ${lesson.category}` : ""}
              </p>
            ) : null}
            <h1>{lesson.title}</h1>
            <p className="hook">{lesson.oneLineHook}</p>
            <p className="analogy">{lesson.everydayAnalogy}</p>
            <LanguageNote
              requested={lesson.requestedLanguage ?? ""}
              served={[lesson.language ?? ""]}
              about="lesson"
            />
          </motion.div>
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
              onChange={(event) => {
                setSlider(Number(event.target.value));
                if (activeSound) {
                  scape.current?.playCue("slide");
                }
              }}
            />
            <output ref={count} />
          </div>
        ) : null}

        {asking ? (
          <Answers
            prompt={asking.prompt}
            answers={answers}
            picked={picked}
            onPick={(id) => {
              setPicked(id);
              if (activeSound && id !== null) {
                scape.current?.playCue("pick");
              }
            }}
          />
        ) : null}

        <div className="steps" lang="en">
          <div className="dots" aria-hidden="true">
            {Array.from({ length: lastStep + 1 }, (_value, position) => (
              <motion.span
                key={position}
                className={position === step ? "on" : undefined}
                animate={
                  position === step && !reduced ? { scale: 1.25 } : { scale: 1 }
                }
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
              />
            ))}
          </div>
          <div className="moves">
            {step >= 0 ? (
              <motion.button
                type="button"
                className="quiet-button"
                whileHover={reduced ? undefined : { y: -1 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={() => go(step - 1)}
              >
                Back
              </motion.button>
            ) : null}
            {step < lastStep ? (
              <motion.button
                type="button"
                whileHover={reduced ? undefined : { y: -1, scale: 1.02 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={() => go(step + 1)}
              >
                <span key={step < 0 ? "begin" : "next"}>{step < 0 ? "Begin" : "Next"}</span>
              </motion.button>
            ) : null}
          </div>
        </div>
        <GoDeeper lesson={lesson} />
      </div>
    </main>
  );
}

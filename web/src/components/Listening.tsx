import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { type Address, buildAddress } from "../address";
import type { AudioCue, Lesson, Scene } from "../api/modules";
import { LessonBackdrop, ListeningAtmosphere } from "../reactbits/LessonBackdrop";
import { resyncGoogleTranslate } from "../translate";
import { useArrivalFocus, useKeepFocus } from "../useKeepFocus";
import { GoDeeper } from "./GoDeeper";
import { LanguageNote } from "./LessonHeader";
import { Link } from "./Link";

interface ListeningProps {
  lesson: Lesson;
  scenes: Scene[];
  address: Address & { module: string };
  listAddress: string;
}

/** Seconds the way a player shows them: 0:07. */
function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

const SPEEDS = [0.85, 1, 1.25] as const;
const WAVE_BARS = [0.42, 0.78, 0.56, 0.94, 0.64, 0.85, 0.48] as const;

function fallbackCues(text: string, duration: number): AudioCue[] {
  if (duration <= 0) {
    return [];
  }
  const parts = text.match(/[^.!?।—;]+(?:[.!?।—;]+(?:\s+|$)|\s*$)/g)?.filter(Boolean) ?? [text];
  const totalChars = Math.max(1, parts.reduce((sum, part) => sum + part.length, 0));
  let cursor = 0;
  return parts.map((part) => {
    const span = (part.length / totalChars) * duration;
    const cue = { text: part, start: cursor, end: cursor + span };
    cursor += span;
    return cue;
  });
}

function SyncedCaption({
  scene,
  language,
  currentTime,
  duration,
  active,
}: {
  scene: Scene;
  language: string;
  currentTime: number;
  duration: number;
  active: boolean;
}) {
  const cues =
    scene.cues && scene.cues.length > 0 ? scene.cues : fallbackCues(scene.text, duration);

  if (cues.length === 0) {
    return (
      <p className="card-text caption" lang={language}>
        {scene.text}
      </p>
    );
  }

  return (
    <p className="card-text caption caption--synced" lang={language}>
      {cues.map((cue, index) => {
        const isLast = index === cues.length - 1;
        const isRead = currentTime >= cue.end;
        const isCurrent =
          (active || currentTime > 0) &&
          currentTime >= cue.start &&
          (isLast ? currentTime <= cue.end + 0.25 : currentTime < cue.end);
        const stateClass = isCurrent
          ? "caption-line is-active"
          : isRead
            ? "caption-line is-read"
            : "caption-line";

        if (!isCurrent) {
          return (
            <span key={index} className={stateClass}>
              {cue.text}
            </span>
          );
        }

        const span = Math.max(0.05, cue.end - cue.start);
        const progress = Math.min(1, Math.max(0, (currentTime - cue.start) / span));
        const segments = cue.text.split(/(\s+)/);
        const wordIndices = segments
          .map((seg, idx) => (/\S/.test(seg) ? idx : -1))
          .filter((idx) => idx >= 0);
        const activeWordPos = Math.min(
          wordIndices.length - 1,
          Math.floor(progress * Math.max(1, wordIndices.length)),
        );
        const activeSegmentIdx = wordIndices[activeWordPos] ?? -1;

        return (
          <span key={index} className={stateClass} aria-current="true">
            {segments.map((seg, sIdx) => {
              if (!/\S/.test(seg)) {
                return seg;
              }
              const wordClass =
                sIdx < activeSegmentIdx
                  ? "caption-word is-word-read"
                  : sIdx === activeSegmentIdx
                    ? "caption-word is-word-active"
                    : "caption-word";
              return (
                <span key={sIdx} className={wordClass}>
                  {seg}
                </span>
              );
            })}
          </span>
        );
      })}
    </p>
  );
}

/** A lesson to listen to: its title, the part being played, and the player. No pictures. */
export function Listening({ lesson, scenes, address, listAddress }: ListeningProps) {
  const last = scenes.length - 1;
  // The closing question has no sound, so an address at the question opens on the last part.
  const [part, setPart] = useState(() =>
    Math.max(0, address.challenge ? last : scenes.findIndex((scene) => scene.id === address.scene)),
  );
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [liveTime, setLiveTime] = useState(0);
  const [length, setLength] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [failed, setFailed] = useState(false);
  // Whether the words show is kept here and nowhere else: not in the address, not in storage.
  const [wordsOn, setWordsOn] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  // What the listener last asked for, so that sound carries on from one part into the next.
  const listening = useRef(false);
  const page = useRef<HTMLElement>(null);
  const partBlock = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useArrivalFocus(page);
  useKeepFocus(partBlock, part);

  useEffect(() => {
    resyncGoogleTranslate();
  }, [lesson.slug, part, wordsOn]);

  useEffect(() => {
    setLiveTime(time);
  }, [time]);

  useEffect(() => {
    if (!playing || !wordsOn) {
      return undefined;
    }
    let raf = 0;
    const sync = () => {
      if (audio.current) {
        setLiveTime(audio.current.currentTime);
      }
      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, [playing, wordsOn]);

  const scene = scenes[part];
  const language = lesson.language || "en";
  const allows = lesson.allows;
  // The server says whether this mode may make sound, and the page's own mode has the last
  // word: in No audio nothing here makes sound or a caption, whatever the answer says (FR-2.3).
  // A part with no sound file, or with one that did not load, is read instead: a missing
  // track is a normal state, not an error.
  const sound =
    address.mode !== "no_audio" && allows?.audio && !failed ? scene?.audio : undefined;

  const go = useCallback(
    (next: number) => {
      setPart(next);
      setTime(0);
      setLength(0);
      setFailed(false);
      window.history.replaceState(null, "", buildAddress({ ...address, scene: scenes[next].id }));
    },
    [scenes, address],
  );

  useLayoutEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) {
        return;
      }
      if (event.key === "ArrowRight" && part < last) {
        go(part + 1);
      } else if (event.key === "ArrowLeft" && part > 0) {
        go(part - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, part, last]);

  // The sound's address is handed to the element here, not in the markup, so that every way
  // of leaving it (another part, another mode, another page) stops and unloads it at once.
  useLayoutEffect(() => {
    const element = audio.current;
    if (!element || !sound) {
      return undefined;
    }
    element.src = sound;
    element.playbackRate = speed;
    if (listening.current) {
      // A play that is cut short, as when the listener moves on, is not an error.
      element.play().catch(() => {});
    }
    return () => {
      element.pause();
      element.removeAttribute("src");
      element.load();
    };
  }, [sound, speed]);

  const jumpBy = (delta: number) => {
    const element = audio.current;
    if (!element) {
      return;
    }
    const max = length > 0 ? length : element.duration || 0;
    const next = Math.max(0, Math.min(max || time + delta, time + delta));
    element.currentTime = next;
    setTime(next);
  };

  const toggle = () => {
    const element = audio.current;
    if (!element) {
      return;
    }
    listening.current = element.paused;
    if (element.paused) {
      // The browser may refuse, or the listener may move on first: neither is an error.
      element.play().catch(() => {});
    } else {
      element.pause();
    }
  };

  return (
    <main className="page lesson listening" ref={page} tabIndex={-1} aria-label={lesson.title}>
      <LessonBackdrop
        slug={lesson.slug || address.module}
        energy={playing ? 0.96 : 0.42}
        opacity={0.85}
        className="listening-backdrop"
      />
      <ListeningAtmosphere slug={lesson.slug || address.module} playing={playing} />
      <Link className="back" href={listAddress}>
        All lessons
      </Link>
      <h1 lang={language}>{lesson.title}</h1>
      <LanguageNote
        requested={lesson.requestedLanguage ?? ""}
        served={[lesson.language ?? ""]}
        about="lesson"
      />

      {scene ? (
        <>
          {/* Read out by a screen reader only when there is no sound for it to talk over. */}
          <div className="part" ref={partBlock} tabIndex={-1} aria-live={sound ? "off" : "polite"}>
            <p className="part-count" key={part}>
              Part {part + 1} of {scenes.length}
            </p>
            {sound ? null : (
              <motion.p
                key={scene.id}
                className="card-text"
                lang={language}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {scene.text}
              </motion.p>
            )}
          </div>

          {sound ? (
            <div className="player">
              <audio
                ref={audio}
                preload="metadata"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                onDurationChange={(event) => {
                  const seconds = event.currentTarget.duration;
                  setLength(Number.isFinite(seconds) ? seconds : 0);
                }}
                onEnded={() => {
                  if (part < last) {
                    go(part + 1);
                  } else {
                    // The lesson is over. The button is set here, not left to whether the
                    // browser reports a pause of its own at the end.
                    listening.current = false;
                    setPlaying(false);
                  }
                }}
                onError={() => setFailed(true)}
              />
              <div className="play-wrap">
                {playing && !reduced ? (
                  <>
                    <motion.div
                      className="play-halo"
                      aria-hidden="true"
                      initial={{ scale: 0.96, opacity: 0.5 }}
                      animate={{ scale: [0.98, 1.2, 0.98], opacity: [0.5, 0.12, 0.5] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.div
                      className="play-halo play-halo-outer"
                      aria-hidden="true"
                      initial={{ scale: 1.02, opacity: 0.35 }}
                      animate={{ scale: [1.02, 1.36, 1.02], opacity: [0.32, 0.04, 0.32] }}
                      transition={{ duration: 2.2, delay: 0.55, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </>
                ) : null}
                <motion.button
                  type="button"
                  className="play"
                  whileHover={reduced ? undefined : { scale: 1.03 }}
                  whileTap={reduced ? undefined : { scale: 0.96 }}
                  onClick={toggle}
                >
                  <span key={playing ? "pause" : "play"}>{playing ? "Pause" : "Play"}</span>
                </motion.button>
              </div>
              <div className="scrub">
                <input
                  type="range"
                  aria-label="Position in this part"
                  aria-valuetext={`${clock(time)} of ${clock(length)}`}
                  min={0}
                  max={length}
                  step="any"
                  value={time}
                  onChange={(event) => {
                    const to = Number(event.target.value);
                    if (audio.current) {
                      audio.current.currentTime = to;
                    }
                    setTime(to);
                  }}
                />
                <span className="clock">
                  {clock(time)} / {clock(length)}
                </span>
              </div>
              <div className="player-tools">
                <div className="listening-waves" aria-hidden="true">
                  {WAVE_BARS.map((height, index) => (
                    <motion.span
                      key={index}
                      className="listening-wave-bar"
                      animate={
                        playing && !reduced
                          ? { scaleY: [height * 0.45, Math.min(1, height * 1.15), height * 0.5] }
                          : { scaleY: 0.32 }
                      }
                      transition={
                        playing && !reduced
                          ? {
                              duration: 0.9 + index * 0.11,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }
                          : { duration: 0.2 }
                      }
                    />
                  ))}
                </div>
                <div className="player-jumps">
                  <button
                    type="button"
                    className="quiet-button jump-button"
                    aria-label="Back 10 seconds"
                    onClick={() => jumpBy(-10)}
                  >
                    -10s
                  </button>
                  <button
                    type="button"
                    className="quiet-button jump-button"
                    aria-label="Forward 10 seconds"
                    onClick={() => jumpBy(10)}
                  >
                    +10s
                  </button>
                  <select
                    className="speed-select"
                    aria-label="Playback speed"
                    value={String(speed)}
                    onChange={(event) => {
                      const nextSpeed = Number(event.target.value);
                      setSpeed(nextSpeed);
                      if (audio.current) {
                        audio.current.playbackRate = nextSpeed;
                      }
                    }}
                  >
                    {SPEEDS.map((rate) => (
                      <option key={rate} value={String(rate)}>
                        {rate}×
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : null}

          <div className="listening-rail" aria-hidden="true">
            <motion.div
              className="listening-rail-fill"
              initial={false}
              animate={{ scaleX: (part + 1) / scenes.length }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 26 }}
            />
          </div>

          <div className="dots listening-dots" aria-hidden="true">
            {scenes.map((item, index) => (
              <motion.span
                key={item.id}
                className={index === part ? "on" : undefined}
                animate={index === part && !reduced ? { scale: 1.25 } : { scale: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
              />
            ))}
          </div>

          <div className="moves">
            {part > 0 ? (
              <motion.button
                type="button"
                className="quiet-button"
                whileHover={reduced ? undefined : { y: -1 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={() => go(part - 1)}
              >
                Previous part
              </motion.button>
            ) : null}
            {part < last ? (
              // One lit button at a time: Play when there is sound, Next part when there is none.
              <motion.button
                type="button"
                className={sound ? "quiet-button" : undefined}
                whileHover={reduced ? undefined : { y: -1, scale: 1.02 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                onClick={() => go(part + 1)}
              >
                Next part
              </motion.button>
            ) : null}
          </div>

          {sound && allows?.captions ? (
            <>
              <label className="show-words">
                <input
                  type="checkbox"
                  checked={wordsOn}
                  onChange={(event) => setWordsOn(event.target.checked)}
                />
                Show the words
              </label>
              {wordsOn ? (
                // Named a caption on purpose: the no-audio guard looks for that name.
                <motion.div
                  key={`cap-${scene.id}`}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduced ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <SyncedCaption
                    scene={scene}
                    language={language}
                    currentTime={liveTime}
                    duration={length}
                    active={playing}
                  />
                </motion.div>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
      <GoDeeper lesson={lesson} />
    </main>
  );
}

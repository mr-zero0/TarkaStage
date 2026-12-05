import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { type Address, buildAddress } from "../address";
import type { Lesson, Scene } from "../api/modules";
import BlurText from "../reactbits/BlurText";
import { Stage } from "../stage/Stage";
import type { StageFrame } from "../stage/motion";
import type { AnyScene } from "../stage/scenes";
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
  const [sceneId, setSceneId] = useState<string | null>(address.scene);
  const [slider, setSlider] = useState<number | null>(null);
  const cardId = useId();
  const count = useRef<HTMLOutputElement>(null);

  const index = scenes.findIndex((scene) => scene.id === sceneId);
  const scene = index >= 0 ? scenes[index] : null;
  const parameter = scene?.parameter;

  const go = useCallback(
    (next: number) => {
      const id = next >= 0 ? scenes[next].id : null;
      setSceneId(id);
      setSlider(null);
      window.history.replaceState(null, "", buildAddress({ ...address, scene: id }));
    },
    [scenes, address],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The slider uses the arrow keys itself.
      if (event.target instanceof HTMLInputElement) {
        return;
      }
      if (event.key === "ArrowRight" && index < scenes.length - 1) {
        go(index + 1);
      } else if (event.key === "ArrowLeft" && index >= 0) {
        go(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, scenes.length]);

  const target = useMemo(
    () => kind.target(scene ? scene.visual.params : null, slider),
    [kind, scene, slider],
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
    <main className="theatre">
      <div className="cloth">
        <Stage
          kind={kind}
          target={target}
          quick={slider !== null}
          label={scene ? scene.text : lesson.title}
          onFrame={showReadout}
        />
        <Link className="pill" href={listAddress}>
          All lessons
        </Link>
      </div>

      <div className="band">
        {scene ? (
          <div id={cardId} className="card" data-role="card">
            <BlurText
              key={scene.id}
              text={scene.text}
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
          <div className="opening">
            <h1>{lesson.title}</h1>
            <p className="hook">{lesson.oneLineHook}</p>
            <p className="analogy">{lesson.everydayAnalogy}</p>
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

        <div className="steps">
          <div className="dots" aria-hidden="true">
            {scenes.map((each, position) => (
              <span key={each.id} className={position === index ? "on" : undefined} />
            ))}
          </div>
          <div className="moves">
            {index >= 0 ? (
              <button type="button" className="quiet-button" onClick={() => go(index - 1)}>
                Back
              </button>
            ) : null}
            {index < scenes.length - 1 ? (
              <button type="button" onClick={() => go(index + 1)}>
                {index < 0 ? "Begin" : "Next"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

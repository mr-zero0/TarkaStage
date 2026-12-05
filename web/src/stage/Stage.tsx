import { useEffect, useRef } from "react";

import { type Engine, startEngine } from "./engine";
import type { StageFrame } from "./motion";
import type { AnyScene } from "./scenes";

interface StageProps {
  /** The drawing rules for this lesson's kind of scene. Fixed for the life of the stage. */
  kind: AnyScene;
  target: StageFrame;
  /** True while the reader drags a control: follow at once instead of playing a beat. */
  quick: boolean;
  /** Text alternative for the picture: the scene's own card. */
  label: string;
  onFrame?: (frame: StageFrame) => void;
}

export function Stage({ kind, target, quick, label, onFrame }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const first = useRef({ kind, target });
  const latestOnFrame = useRef(onFrame);
  latestOnFrame.current = onFrame;

  useEffect(() => {
    if (!canvas.current) {
      return undefined;
    }
    const started = startEngine(canvas.current, first.current.kind, first.current.target, (frame) =>
      latestOnFrame.current?.(frame),
    );
    engine.current = started;
    return () => {
      started.stop();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.moveTo(target, quick);
  }, [target, quick]);

  return <canvas ref={canvas} className="stage" role="img" aria-label={label} />;
}

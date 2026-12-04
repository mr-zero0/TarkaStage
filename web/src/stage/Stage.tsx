import { useEffect, useRef } from "react";

import { type Engine, startEngine } from "./engine";
import type { Frame } from "./motion";

interface StageProps {
  target: Frame;
  /** True while the reader drags a control: follow at once instead of playing a beat. */
  quick: boolean;
  /** Text alternative for the picture: the scene's own card. */
  label: string;
  onFrame?: (frame: Frame) => void;
}

export function Stage({ target, quick, label, onFrame }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const firstTarget = useRef(target);
  const latestOnFrame = useRef(onFrame);
  latestOnFrame.current = onFrame;

  useEffect(() => {
    if (!canvas.current) {
      return undefined;
    }
    const started = startEngine(canvas.current, firstTarget.current, (frame) =>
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

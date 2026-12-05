import { motion, useReducedMotion } from "motion/react";

import type { Answer, Challenge, Scene, Visual } from "../api/modules";

/**
 * What the stage shows at the closing question: the picked answer's picture, else the
 * question's own, else the last scene's.
 */
export function challengePicture(
  scenes: Scene[],
  challenge: Challenge,
  picked: string | null,
): Visual | undefined {
  const answer = challenge.options?.find((each) => each.id === picked);
  return answer?.visual ?? challenge.visual ?? scenes[scenes.length - 1]?.visual;
}

interface AnswersProps {
  /** The question, as the name of the group for screen readers. */
  prompt: string;
  answers: Answer[];
  picked: string | null;
  /** Called with the answer's id, or with null when the reader takes the answer back. */
  onPick: (id: string | null) => void;
}

/** The answers to a closing question. None is marked right or wrong: the content marks none. */
export function Answers({ prompt, answers, picked, onPick }: AnswersProps) {
  const reduced = useReducedMotion();

  return (
    <div className="answers" role="group" aria-label={prompt}>
      {answers.map((answer, index) => {
        const isPicked = answer.id === picked;
        return (
          <motion.button
            key={answer.id}
            type="button"
            className={isPicked ? "answer picked" : "answer"}
            aria-pressed={isPicked}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={reduced ? undefined : { y: -1 }}
            whileTap={reduced ? undefined : { scale: 0.985 }}
            transition={
              reduced ? { duration: 0 } : { duration: 0.22, delay: Math.min(index * 0.04, 0.16) }
            }
            onClick={() => onPick(isPicked ? null : answer.id)}
          >
            {isPicked ? (
              <motion.span
                layoutId="challenge-picked-bg"
                className="answer-glow"
                aria-hidden="true"
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
              />
            ) : null}
            <span className="answer-label">{answer.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

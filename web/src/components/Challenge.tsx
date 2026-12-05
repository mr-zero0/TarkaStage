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
  return (
    <div className="answers" role="group" aria-label={prompt}>
      {answers.map((answer) => (
        <button
          key={answer.id}
          type="button"
          className={answer.id === picked ? "answer picked" : "answer"}
          aria-pressed={answer.id === picked}
          onClick={() => onPick(answer.id === picked ? null : answer.id)}
        >
          {answer.label}
        </button>
      ))}
    </div>
  );
}

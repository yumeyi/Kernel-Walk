import { useEffect, useMemo, useState } from 'react';
import type { PlayerControls } from './usePlayer';

export interface PredictOption {
  id: string;
  label: string;
}

/** A guess the learner can make before a step is shown. */
export interface PredictQuestion {
  prompt: string;
  options: PredictOption[];
  answer: string;
}

export interface PredictFeedback {
  /** The step the answer is about. */
  index: number;
  right: boolean;
  answer: string;
}

/**
 * "Predict, then see": when enabled and the next step is one `questionFor(step)` describes, the
 * question is shown and Next / autoplay wait for an answer (or Skip); answering reveals the step.
 * Scrubbing, Home/End and the timeline still move freely (predicting is opt-in and never traps).
 *
 * Returns player controls to pass to `Player` instead of the raw ones.
 */
export function usePredict(
  player: PlayerControls,
  enabled: boolean,
  questionFor: (step: number) => PredictQuestion | null,
  /** Resets answers and score (e.g. the trace changed). */
  resetKey: unknown,
) {
  const [answered, setAnswered] = useState<ReadonlySet<number>>(() => new Set());
  const [feedback, setFeedback] = useState<PredictFeedback | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [prevKey, setPrevKey] = useState(resetKey);
  if (!Object.is(prevKey, resetKey)) {
    setPrevKey(resetKey);
    setAnswered(new Set());
    setFeedback(null);
    setScore({ right: 0, total: 0 });
  }

  const target = player.index + 1;
  const pending =
    enabled && target < player.length && !answered.has(target) ? questionFor(target) : null;

  // Autoplay stops in front of a question.
  const { playing, pause } = player;
  useEffect(() => {
    if (pending && playing) pause();
  }, [pending, playing, pause]);

  const question = pending;

  const controls = useMemo<PlayerControls>(
    () => ({
      ...player,
      // Wait for the answer that is on screen.
      next: () => {
        if (!pending) player.next();
      },
      toggle: () => {
        if (player.playing || !pending) player.toggle();
      },
    }),
    [player, pending],
  );

  const answer = (id: string) => {
    if (!question) return;
    const right = id === question.answer;
    setAnswered((s) => new Set(s).add(target));
    setScore((s) => ({ right: s.right + (right ? 1 : 0), total: s.total + 1 }));
    setFeedback({
      index: target,
      right,
      answer: question.options.find((o) => o.id === question.answer)?.label ?? question.answer,
    });
    player.next();
  };
  const skip = () => {
    setAnswered((s) => new Set(s).add(target));
    setFeedback(null);
    player.next();
  };

  return {
    controls,
    question,
    /** Feedback on the step now shown (hidden once the learner moves on). */
    feedback: feedback && feedback.index === player.index ? feedback : null,
    score,
    answer,
    skip,
  };
}

export type Predict = ReturnType<typeof usePredict>;

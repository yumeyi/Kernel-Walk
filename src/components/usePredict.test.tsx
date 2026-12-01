import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePlayer } from './usePlayer';
import { usePredict, type PredictQuestion } from './usePredict';

// Steps 2 and 4 have a question; the answer is always "b".
const ask = (step: number): PredictQuestion | null =>
  step === 2 || step === 4
    ? {
        prompt: `q${step}`,
        options: [
          { id: 'a', label: 'A' },
          { id: 'b', label: 'B' },
        ],
        answer: 'b',
      }
    : null;

function mount(enabled: boolean) {
  return renderHook(
    ({ on }) => {
      const player = usePlayer(6);
      return { player, predict: usePredict(player, on, ask, 'trace') };
    },
    { initialProps: { on: enabled } },
  );
}

describe('usePredict', () => {
  it('does nothing when disabled', () => {
    const { result } = mount(false);
    act(() => result.current.predict.controls.next());
    act(() => result.current.predict.controls.next());
    expect(result.current.player.index).toBe(2);
    expect(result.current.predict.question).toBeNull();
  });

  it('holds Next before a question, scores answers and shows feedback on the revealed step', () => {
    const { result } = mount(true);
    act(() => result.current.predict.controls.next());
    expect(result.current.predict.question?.prompt).toBe('q2');
    act(() => result.current.predict.controls.next()); // waits for the answer
    expect(result.current.player.index).toBe(1);

    act(() => result.current.predict.answer('a'));
    expect(result.current.player.index).toBe(2);
    expect(result.current.predict.feedback).toMatchObject({ right: false, answer: 'B' });
    expect(result.current.predict.score).toEqual({ right: 0, total: 1 });

    act(() => result.current.predict.controls.next());
    expect(result.current.predict.feedback).toBeNull();
    expect(result.current.predict.question?.prompt).toBe('q4');
    act(() => result.current.predict.answer('b'));
    expect(result.current.predict.score).toEqual({ right: 1, total: 2 });

    // Going back does not ask an answered question again.
    act(() => result.current.player.seek(1));
    expect(result.current.predict.question).toBeNull();
  });

  it('skip reveals without scoring, and scrubbing is never blocked', () => {
    const { result } = mount(true);
    act(() => result.current.player.seek(1));
    act(() => result.current.predict.skip());
    expect(result.current.player.index).toBe(2);
    expect(result.current.predict.score.total).toBe(0);
    act(() => result.current.player.seek(5));
    expect(result.current.player.index).toBe(5);
  });
});

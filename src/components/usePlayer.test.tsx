import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isTypingTarget, usePlayer } from './usePlayer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('steps, clamps at both ends and plays to the end', () => {
  const { result } = renderHook(() => usePlayer(3));
  act(() => result.current.prev());
  expect(result.current.index).toBe(0);
  act(() => result.current.last());
  act(() => result.current.next());
  expect(result.current.index).toBe(2);
  act(() => result.current.first());
  act(() => result.current.play());
  // Each step schedules the next timer after re-rendering, so advance one tick per act().
  for (let i = 0; i < 5; i++) act(() => void vi.advanceTimersByTime(1000));
  expect(result.current.index).toBe(2);
  expect(result.current.playing).toBe(false);
});

it('resets synchronously to step 0 when resetKey changes (no stale index flash)', () => {
  const observed: number[] = [];
  const { result, rerender } = renderHook(
    ({ len, k }) => {
      const p = usePlayer(len, k);
      observed.push(p.index);
      return p;
    },
    { initialProps: { len: 10, k: 'a' } },
  );
  act(() => result.current.seek(8));
  expect(result.current.index).toBe(8);
  observed.length = 0;
  rerender({ len: 4, k: 'b' });
  expect(result.current.index).toBe(0);
  // Every render after resetKey changed must see index 0, never clamped 3.
  expect(observed.every((i) => i === 0)).toBe(true);
});

it('keeps action callbacks referentially stable across steps', () => {
  const { result } = renderHook(() => usePlayer(5));
  const { next, prev, toggle } = result.current;
  act(() => result.current.next());
  expect(result.current.next).toBe(next);
  expect(result.current.prev).toBe(prev);
  expect(result.current.toggle).toBe(toggle);
});

it('distinguishes text inputs from radio/checkbox in isTypingTarget', () => {
  const text = document.createElement('input');
  text.type = 'text';
  const num = document.createElement('input');
  num.type = 'number';
  const radio = document.createElement('input');
  radio.type = 'radio';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  expect(isTypingTarget(text)).toBe(true);
  expect(isTypingTarget(num)).toBe(true);
  expect(isTypingTarget(radio)).toBe(false);
  expect(isTypingTarget(checkbox)).toBe(false);
});

it('pauses playback on manual seek and lets seek target a newly appended tail step', () => {
  const { result, rerender } = renderHook(({ len }) => usePlayer(len, 0, { baseIntervalMs: 500 }), {
    initialProps: { len: 3 },
  });
  act(() => result.current.play());
  expect(result.current.playing).toBe(true);
  act(() => result.current.seek(1));
  expect(result.current.playing).toBe(false);
  expect(result.current.index).toBe(1);

  // Seek to new tail 3 while growing trace length from 3 → 4 in the same update.
  act(() => result.current.seek(3));
  rerender({ len: 4 });
  expect(result.current.index).toBe(3);
  act(() => result.current.prev());
  expect(result.current.index).toBe(2);
});

it('treats a non-finite seek target as a valid step instead of leaving the index NaN', () => {
  const { result } = renderHook(() => usePlayer(5));
  act(() => result.current.seek(3));
  act(() => result.current.seek(Number.NaN));
  expect(result.current.index).toBe(0);
  act(() => result.current.seek(Number.POSITIVE_INFINITY));
  expect(result.current.index).toBe(4);
  act(() => result.current.seek(Number.NEGATIVE_INFINITY));
  expect(result.current.index).toBe(0);
});

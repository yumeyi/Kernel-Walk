import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export const SPEEDS = [0.5, 1, 2, 4] as const;
const DEFAULT_BASE_INTERVAL_MS = 900;

export interface PlayerOptions {
  /** Base interval at 1× speed in ms (default: 900). */
  baseIntervalMs?: number;
}

export interface PlayerControls {
  index: number;
  length: number;
  playing: boolean;
  speed: number;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  first: () => void;
  last: () => void;
  seek: (i: number) => void;
  setSpeed: (s: number) => void;
}

/** Playback state over a trace of `length` steps. Resets to step 0 synchronously whenever `resetKey` changes. */
export function usePlayer(
  length: number,
  resetKey?: unknown,
  options?: PlayerOptions,
): PlayerControls {
  const baseIntervalMs = options?.baseIntervalMs ?? DEFAULT_BASE_INTERVAL_MS;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);

  // Adjust synchronously during render so switching inputs never flashes a stale step index.
  let effectiveIndex = index;
  let effectivePlaying = playing;
  if (!Object.is(prevResetKey, resetKey)) {
    setPrevResetKey(resetKey);
    setIndex(0);
    setPlaying(false);
    effectiveIndex = 0;
    effectivePlaying = false;
  }

  const maxIndex = Math.max(0, length - 1);
  // NaN would otherwise survive Math.min/max and leave the player on a step that does not exist.
  const clamp = useCallback(
    (i: number) => (Number.isFinite(i) ? Math.max(0, Math.min(maxIndex, i)) : i > 0 ? maxIndex : 0),
    [maxIndex],
  );
  const clampedIndex = clamp(effectiveIndex);
  const atEnd = clampedIndex >= maxIndex;

  // Keep latest state in a ref so action callbacks stay referentially stable across steps.
  const latestRef = useRef({ atEnd, playing: effectivePlaying, maxIndex, clamp });
  latestRef.current = { atEnd, playing: effectivePlaying, maxIndex, clamp };

  useEffect(() => {
    if (!effectivePlaying) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(
      () => setIndex((i) => clamp(Math.min(i, maxIndex) + 1)),
      baseIntervalMs / speed,
    );
    return () => window.clearTimeout(id);
  }, [effectivePlaying, clampedIndex, speed, atEnd, clamp, maxIndex, baseIntervalMs]);

  const actions = useMemo(
    () => ({
      play: () => {
        if (latestRef.current.atEnd) setIndex(0);
        setPlaying(true);
      },
      pause: () => setPlaying(false),
      toggle: () => {
        if (latestRef.current.playing) setPlaying(false);
        else {
          if (latestRef.current.atEnd) setIndex(0);
          setPlaying(true);
        }
      },
      next: () => {
        setPlaying(false);
        setIndex((i) => latestRef.current.clamp(Math.min(i, latestRef.current.maxIndex) + 1));
      },
      prev: () => {
        setPlaying(false);
        setIndex((i) => latestRef.current.clamp(Math.min(i, latestRef.current.maxIndex) - 1));
      },
      first: () => {
        setPlaying(false);
        setIndex(0);
      },
      last: () => {
        setPlaying(false);
        setIndex(latestRef.current.maxIndex);
      },
      // Pause on manual scrub/seek so the playback timer never fights the user's slider thumb.
      // Only floor at 0 here (upper bound is applied via clampedIndex on render) so callers that
      // append to an action trace and seek to the new tail in the same handler work cleanly.
      seek: (i: number) => {
        setPlaying(false);
        setIndex(Number.isNaN(i) ? 0 : Math.max(0, Math.trunc(i)));
      },
      setSpeed,
    }),
    [],
  );

  return useMemo(
    () => ({
      index: clampedIndex,
      length,
      playing: effectivePlaying,
      speed,
      atEnd,
      ...actions,
    }),
    [clampedIndex, length, effectivePlaying, speed, atEnd, actions],
  );
}

const NON_TYPING_INPUT_TYPES = new Set(['radio', 'checkbox', 'button', 'submit', 'reset']);

/** True when a key event comes from a text/range/select field, so global shortcuts must not fire. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type.toLowerCase();
    return !NON_TYPING_INPUT_TYPES.has(type);
  }
  return false;
}

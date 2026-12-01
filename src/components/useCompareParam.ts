import { useLayoutEffect } from 'react';
import { useLessonParam } from './useLessonParam';

/**
 * The "compare with" choice (`?vs=`). Comparing an option with itself is no comparison, so
 * whenever the main choice becomes the compared one — by a tab, a preset or the URL — `vs` is
 * dropped from the URL instead of being hidden and coming back after the next switch.
 */
export function useCompareParam<T extends string>(
  allowed: readonly T[],
  main: T,
): [T | '', (next: T | null) => void] {
  const [vsParam, setVs] = useLessonParam<'' | T>('vs', '', ['', ...allowed]);
  useLayoutEffect(() => {
    if (vsParam && vsParam === main) setVs(null);
  }, [vsParam, main, setVs]);
  return [vsParam && vsParam !== main ? vsParam : '', setVs];
}

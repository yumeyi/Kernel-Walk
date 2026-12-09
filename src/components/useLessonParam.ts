import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

// React Router's `setSearchParams(fn)` passes the render-time `searchParams` snapshot to `fn`, and
// it commits navigations in a transition, so several setters before the next commit (in one event,
// or a microtask or timer apart) would overwrite each other. Accumulate updates made from the same
// router location until a render shows that location has changed.
let batchKey: string | null = null;
let batchParams: URLSearchParams | null = null;

/**
 * Syncs a small lesson parameter (such as `preset`, `scenario`, or `mode`) with the URL query
 * string (`location.search`). Values are validated against `allowed`; invalid or default values
 * keep the URL clean, while non-default selections become shareable links and survive language
 * switches.
 *
 * `set(value, { explicit: true })` writes the value even when it is the default. Use it for a
 * setting chosen by hand while `?preset=` stays in the URL: a preset implies its own value for a
 * missing key (`usePresetUrlFill`), so dropping a hand-picked default would bring the preset's value
 * back on a reload (Fix16 M-U04-01).
 */
export function useLessonParam<T extends string>(
  key: string,
  defaultValue: T,
  /** The values accepted from the URL: a list, or a test for open-ended ids. */
  allowed: readonly T[] | ((raw: string) => boolean),
): [T, (next: T | null, opts?: { explicit?: boolean }) => void] {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const ok = (v: string) =>
    typeof allowed === 'function' ? allowed(v) : (allowed as readonly string[]).includes(v);
  const value: T = raw !== null && ok(raw) ? (raw as T) : defaultValue;

  const locRef = useRef({ pathname: location.pathname, search: location.search, params });
  useLayoutEffect(() => {
    locRef.current = { pathname: location.pathname, search: location.search, params };
    // The router has moved on (our update committed, or another navigation): start afresh.
    if (batchKey !== null && batchKey !== `${location.pathname}\0${location.search}`) {
      batchKey = null;
      batchParams = null;
    }
  });

  const setValue = useCallback(
    (next: T | null, { explicit = false }: { explicit?: boolean } = {}) => {
      const cur = locRef.current;
      const curKey = `${cur.pathname}\0${cur.search}`;
      const base = batchParams && batchKey === curKey ? batchParams : cur.params;
      const copy = new URLSearchParams(base);
      if (next === null || (next === defaultValue && !explicit)) copy.delete(key);
      else copy.set(key, next);
      if (copy.toString() === base.toString()) return;
      batchKey = curKey;
      batchParams = copy;
      setParams(new URLSearchParams(copy), { replace: true });
    },
    [key, defaultValue, setParams],
  );

  // A value the lesson does not accept (a mistyped or stale link) falls back to the default; drop
  // it from the URL too, so the address shows what is on screen.
  const invalid = raw !== null && !ok(raw);
  useLayoutEffect(() => {
    if (invalid) setValue(null);
  }, [invalid, setValue]);

  return [value, setValue];
}

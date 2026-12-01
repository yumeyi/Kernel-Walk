import { useLessonParam } from './useLessonParam';

const ID = /^[a-z0-9][a-z0-9-]*$/i;

/**
 * The selected box of an explorer, kept in the URL as `?sel=` so a reload or a shared link opens
 * the same explanation (a language switch already kept it). `valid` lists the ids, or tests them
 * when the lesson looks items up with `find` (an unknown id then simply selects nothing).
 */
export function useSelectionParam<T extends string>(
  valid: readonly T[] | ((raw: string) => boolean) = (raw) => ID.test(raw),
  initial: T | null = null,
): [T | null, (next: T | null | ((cur: T | null) => T | null)) => void] {
  const [raw, setRaw] = useLessonParam<'' | T>('sel', initial ?? '', (v) =>
    v === ''
      ? true
      : typeof valid === 'function'
        ? valid(v)
        : (valid as readonly string[]).includes(v),
  );
  const selected = raw === '' ? null : raw;
  const set = (next: T | null | ((cur: T | null) => T | null)) => {
    const v = typeof next === 'function' ? next(selected) : next;
    setRaw(v ?? (initial === null ? null : ''));
  };
  return [selected, set];
}

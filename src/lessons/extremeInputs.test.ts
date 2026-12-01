import { describe, expect, it } from 'vitest';
import { candidates, dirOf, engines, isTrace, presets, stringMods } from './_testkit';

/**
 * Hostile-input sweep. The UI clamps typed numbers, but values also arrive from URLs, parsed text and
 * programmatic additions, so every engine must survive out-of-range, non-finite and oversized inputs:
 * never throw, never hang, and never emit a runaway trace.
 */
const NUMBERS = [0, -1, 0.5, 1e9, 2 ** 31, Number.MAX_SAFE_INTEGER, NaN, Infinity, -Infinity];
const MAX_STEPS = 20000;
const MAX_MS = 1500;

type Path = (string | number)[];
const skipKey = new Set(['id', 'label', 'title', 'summary', 'description']);
/**
 * Fields of action-log events that are enum discriminators or indices chosen from a fixed list in the UI
 * (a select or a button), never typed by the learner. Corrupting them is a type error, not a user input.
 */
const ENUM_KEYS = new Set([
  'who',
  'kind',
  'thread',
  'proc',
  'event',
  'user',
  'obj',
  'dev',
  'file',
  'device',
  'snap',
  'fd',
  'ring',
  'delta',
  'attack',
]);

function leaves(v: unknown, path: Path, out: { path: Path; kind: 'n' | 's' }[], depth = 0) {
  if (depth > 6) return;
  if (typeof v === 'number') out.push({ path, kind: 'n' });
  else if (typeof v === 'string') out.push({ path, kind: 's' });
  else if (Array.isArray(v)) v.forEach((x, i) => leaves(x, [...path, i], out, depth + 1));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v))
      if (!skipKey.has(k)) leaves(x, [...path, k], out, depth + 1);
}

function setAt(root: unknown, path: Path, value: unknown): unknown {
  if (path.length === 0) return value;
  const [head, ...rest] = path as [string | number, ...Path];
  const clone = (Array.isArray(root) ? [...root] : { ...(root as object) }) as Record<
    string | number,
    unknown
  >;
  clone[head] = setAt(clone[head], rest, value);
  return clone;
}

function nonFinite(v: unknown, depth = 0): boolean {
  if (typeof v === 'number') return !Number.isFinite(v);
  if (depth > 8 || !v || typeof v !== 'object') return false;
  for (const x of Object.values(v)) if (nonFinite(x, depth + 1)) return true;
  return false;
}

const STRINGS = [
  '',
  ' ',
  '9'.repeat(400),
  '1,'.repeat(3000),
  '-1',
  'NaN',
  '__proto__',
  '\u0000',
  'P1;'.repeat(2000),
];

describe('engines survive hostile inputs', () => {
  const failures: string[] = [];
  const skipped = new Set<string>();
  const ran = new Set<string>();
  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const list = presets[`${dir}/presets.ts`]?.PRESETS;
    const strings = stringMods[`${dir}/strings.ts`]?.strings;
    if (!strings || !Array.isArray(list)) continue;
    const simulate = Object.entries(engines[path]!).find(
      ([k, v]) => /^simulate/.test(k) && typeof v === 'function',
    )?.[1] as ((...a: unknown[]) => unknown) | undefined;
    if (!simulate) continue;

    it(
      dir.slice(2),
      () => {
        for (const preset of list as Record<string, unknown>[]) {
          // Pick the first call shape that works on the pristine preset.
          let shape = -1;
          const cands = candidates(engines[path]!, preset);
          for (const [i, args] of cands.entries()) {
            try {
              if (isTrace(simulate(...args), strings)) {
                shape = i;
                break;
              }
            } catch {
              /* try next */
            }
          }
          if (shape < 0) {
            skipped.add(dir.slice(2));
            continue;
          }
          ran.add(dir.slice(2));
          const base = cands[shape]!;
          const pristineBad = nonFinite(simulate(...base));
          const ls: { path: Path; kind: 'n' | 's'; arg: number }[] = [];
          base.forEach((a, arg) => {
            const tmp: { path: Path; kind: 'n' | 's' }[] = [];
            leaves(a, [], tmp);
            for (const l of tmp) ls.push({ ...l, arg });
          });
          // Whole-argument leaf (e.g. simulate(number)).
          for (const l of ls.slice(0, 150)) {
            if (
              ENUM_KEYS.has(String(l.path.at(-1))) ||
              (l.path.length === 0 && typeof base[l.arg] === 'string')
            )
              continue;
            const values = l.kind === 'n' ? NUMBERS : STRINGS;
            for (const v of values) {
              const args = base.map((a, i) => (i === l.arg ? setAt(a, l.path, v) : a));
              const t0 = performance.now();
              let res: unknown;
              try {
                res = simulate(...args);
              } catch (e) {
                failures.push(
                  `${dir.slice(2)} ${preset.id} ${l.path.join('.')}=${String(v).slice(0, 12)}: THROW ${(e as Error).message.slice(0, 80)}`,
                );
                continue;
              }
              const ms = performance.now() - t0;
              if (ms > MAX_MS)
                failures.push(
                  `${dir.slice(2)} ${preset.id} ${l.path.join('.')}=${String(v).slice(0, 12)}: SLOW ${Math.round(ms)}ms`,
                );
              if (!pristineBad && nonFinite(res))
                failures.push(
                  `${dir.slice(2)} ${preset.id} ${l.path.join('.')}=${String(v).slice(0, 12)}: NONFINITE`,
                );
              if (Array.isArray(res) && res.length > MAX_STEPS)
                failures.push(
                  `${dir.slice(2)} ${preset.id} ${l.path.join('.')}=${String(v).slice(0, 12)}: HUGE trace ${res.length}`,
                );
            }
          }
        }
      },
      120000,
    );
  }
  it('drives every lesson that has presets and survives every mutation', () => {
    expect([...skipped].filter((x) => !ran.has(x))).toEqual([]);
    expect(ran.size).toBeGreaterThan(100);
    expect(failures).toEqual([]);
  });
});

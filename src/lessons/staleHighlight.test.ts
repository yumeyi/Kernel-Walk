import { describe, expect, it } from 'vitest';
import { createRng } from '@/engine/rng';
import { candidates, dirOf, engines, isTrace, presets, stringMods } from './_testkit';

/**
 * Stale highlights. State fields that point at "what this step touched" (the last cell, the focused
 * frame, the referenced page …) are drawn as highlights. When a step changes nothing else — a refused
 * request, a no-op tick — but keeps such a field from the previous step, the view keeps highlighting
 * the previous step's object while the narration talks about something else (seen in protection-domains,
 * revocation, access-matrix and vm-considerations).
 *
 * Rule: a refused or no-op step — the state is unchanged apart from transient fields and no code line
 * is marked — must leave every transient field empty.
 */
const TRANSIENT = ['last', 'lastTarget', 'focus', 'ref', 'touched', 'target'] as const;

/** Fields that share a transient name but are read-outs, not highlights (with the reason). */
const NOT_HIGHLIGHT: Record<string, { fields: string[]; why: string }> = {
  'mass-storage/raid': { fields: ['last'], why: 'I/O count of the last operation (a counter)' },
};

type Rec = Record<string, unknown>;
const isObj = (x: unknown): x is Rec => typeof x === 'object' && x !== null && !Array.isArray(x);
const present = (v: unknown) =>
  v !== null && v !== undefined && v !== false && !(Array.isArray(v) && v.length === 0);

function rest(s: Rec): string {
  const o: Rec = {};
  for (const [k, v] of Object.entries(s))
    if (!(TRANSIENT as readonly string[]).includes(k)) o[k] = v;
  return JSON.stringify(o);
}

export function staleSteps(
  trace: { state: unknown; narration: { key: string }; marks?: string[] }[],
  ignore: readonly string[] = [],
): string[] {
  const out: string[] = [];
  for (let i = 1; i < trace.length; i++) {
    const a = trace[i - 1]!.state;
    const b = trace[i]!.state;
    if (!isObj(a) || !isObj(b)) continue;
    const fields = TRANSIENT.filter((f) => f in b && !ignore.includes(f));
    if (fields.length === 0 || rest(a) !== rest(b)) continue;
    // a refused / no-op request: nothing changes and no code runs (no marks)
    if ((trace[i]!.marks ?? []).length > 0) continue;
    const shown = fields.filter((f) => present(b[f]));
    if (shown.length > 0)
      out.push(
        `[${i}] ${trace[i - 1]!.narration.key} -> ${trace[i]!.narration.key} keeps ${shown.map((f) => `${f}=${JSON.stringify(b[f])}`).join(', ')}`,
      );
  }
  return out;
}

const shuffles = (actions: unknown[]) => {
  const out = [actions, [...actions].reverse(), [...actions, ...actions]];
  for (const seed of [1, 2]) {
    const rng = createRng(seed);
    const a = [...actions];
    for (let i = a.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    out.push(
      a,
      actions.flatMap((x) => [x, x]),
    );
  }
  return out;
};

describe('no stale highlights on steps that change nothing', () => {
  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const id = dir.slice(2);
    const list = presets[`${dir}/presets.ts`]?.PRESETS;
    const strings = stringMods[`${dir}/strings.ts`]?.strings;
    if (!strings || !Array.isArray(list)) continue;
    const simulate = Object.entries(engines[path]!).find(
      ([k, v]) => /^simulate/.test(k) && typeof v === 'function',
    )?.[1] as ((...a: unknown[]) => unknown) | undefined;
    if (!simulate) continue;

    it(id, () => {
      const bad = new Set<string>();
      for (const preset of list as Rec[]) {
        const variants = Array.isArray(preset.actions)
          ? shuffles(preset.actions).map((actions) => ({ ...preset, actions }))
          : [preset];
        for (const p of variants)
          for (const args of candidates(engines[path]!, p)) {
            let trace: unknown;
            try {
              trace = simulate(...args);
            } catch {
              continue;
            }
            if (!isTrace(trace, strings)) continue;
            for (const s of staleSteps(trace as never, NOT_HIGHLIGHT[id]?.fields))
              bad.add(`${String(preset.id)} ${s}`);
          }
      }
      expect([...bad]).toEqual([]);
    });
  }
});

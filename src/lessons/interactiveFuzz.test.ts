import { describe, expect, it } from 'vitest';
import { createRng } from '@/engine/rng';
import {
  candidates,
  codeMods,
  dirOf,
  engines,
  format,
  isTrace,
  presets,
  stringMods,
  VIEW_PARAMS,
} from './_testkit';

/**
 * Boundary check for the action-log (interactive) lessons. Presets only cover the designed paths, but
 * learners can issue any sequence (R22.3-1, R22.3-2 and R19.5-2 showed up only off the presets).
 * Each preset's actions are reordered, repeated and extended; for every resulting sequence the engine must
 *  - never throw,
 *  - emit narration keys that exist and format without leftover {placeholders} in both languages,
 *  - highlight only code marks that exist.
 */
const mutations = (actions: unknown[]): { name: string; actions: unknown[] }[] => {
  const out = [{ name: 'reversed', actions: [...actions].reverse() }];
  for (const seed of [1, 2, 3]) {
    const rng = createRng(seed);
    const a = [...actions];
    for (let i = a.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    out.push({ name: `shuffled#${seed}`, actions: a });
  }
  out.push({ name: 'doubled', actions: [...actions, ...actions] });
  out.push({ name: 'each x3', actions: actions.flatMap((x) => [x, x, x]) });
  out.push({
    name: 'long run',
    actions: Array.from({ length: 80 }, (_, i) => actions[i % actions.length]),
  });
  return out;
};

describe('interactive lessons survive arbitrary action orders', () => {
  let covered = 0;
  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const list = presets[`${dir}/presets.ts`]?.PRESETS;
    const strings = stringMods[`${dir}/strings.ts`]?.strings;
    if (!strings || !Array.isArray(list)) continue;
    const withActions = (list as Record<string, unknown>[]).filter(
      (p) => Array.isArray(p.actions) && p.actions.length > 0,
    );
    if (withActions.length === 0) continue;
    const simulate = Object.entries(engines[path]!).find(
      ([k, v]) => /^simulate/.test(k) && typeof v === 'function',
    )?.[1] as ((...a: unknown[]) => unknown) | undefined;
    if (!simulate) continue;
    const marks = codeMods[`${dir}/code.ts`]?.code?.marks;

    it(dir.slice(2), () => {
      for (const preset of withActions) {
        // Find which call shape drives this lesson, then reuse it for the mutated sequences.
        const shapes = candidates(engines[path]!, preset);
        const shape = shapes.findIndex((args) => {
          try {
            return isTrace(simulate(...args), strings);
          } catch {
            return false;
          }
        });
        expect(shape, `${preset.id}: no working call shape`).toBeGreaterThanOrEqual(0);
        covered++;
        for (const m of mutations(preset.actions as unknown[])) {
          const args = candidates(engines[path]!, { ...preset, actions: m.actions })[shape]!;
          const trace = simulate(...args);
          const where = `${preset.id} / ${m.name}`;
          // The reducer must be pure: replaying a prefix gives exactly the first steps of the full trace
          // (no hidden state, no mutation of earlier snapshots).
          const half = m.actions.slice(0, Math.max(1, Math.floor(m.actions.length / 2)));
          const prefix = simulate(
            ...candidates(engines[path]!, { ...preset, actions: half })[shape]!,
          ) as unknown[];
          expect(
            JSON.stringify(prefix),
            `${where}: a prefix replays differently from the full trace`,
          ).toBe(JSON.stringify((trace as unknown[]).slice(0, prefix.length)));
          expect(isTrace(trace, strings), `${where}: not a valid trace`).toBe(true);
          for (const [i, step] of (
            trace as { narration: { key: string; params?: never }; marks?: string[] }[]
          ).entries()) {
            for (const loc of ['en', 'zh-TW'] as const)
              expect(
                format(
                  strings[loc][step.narration.key]!,
                  step.narration.params,
                  VIEW_PARAMS[dir.slice(2)],
                ),
                `${where}[${i}] ${loc} ${step.narration.key}`,
              ).not.toMatch(/\{\w+\}/);
            if (marks)
              for (const mk of step.marks ?? [])
                expect(marks[mk], `${where}[${i}] mark "${mk}"`).toBeDefined();
          }
        }
      }
    });
  }

  it('covers the interactive lessons', () => {
    expect(covered).toBeGreaterThan(30);
  });
});

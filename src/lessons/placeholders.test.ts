import { describe, expect, it } from 'vitest';
import {
  candidates,
  dirOf,
  engines,
  format,
  isTrace,
  presets,
  stringMods,
  VIEW_PARAMS,
} from './_testkit';

/**
 * Placeholder integrity: run every preset of every lesson whose engine can be driven generically,
 * format each step's narration in both languages and assert no `{param}` is left unreplaced.
 * (Catches strings that use a parameter the engine never passes — e.g. R19.2-1, R22.1-1.)
 */
describe('narration placeholders', () => {
  let covered = 0;
  const skipped: string[] = [];

  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const presetMod = presets[`${dir}/presets.ts`];
    const strings = stringMods[`${dir}/strings.ts`]?.strings;
    const list = presetMod?.PRESETS;
    if (!strings || !Array.isArray(list)) continue;
    const simulate = Object.entries(engines[path]!).find(
      ([k, v]) => /^simulate/.test(k) && typeof v === 'function',
    )?.[1] as ((...a: unknown[]) => unknown) | undefined;
    if (!simulate) continue;

    it(`${dir.slice(2)}: no unreplaced {placeholders} in any preset step`, () => {
      let ran = 0;
      for (const preset of list as Record<string, unknown>[]) {
        for (const args of candidates(engines[path]!, preset)) {
          let trace: unknown;
          try {
            trace = simulate(...args);
          } catch {
            continue;
          }
          if (!isTrace(trace, strings)) continue;
          ran++;
          for (const loc of ['en', 'zh-TW'] as const)
            for (const [i, step] of trace.entries()) {
              const text = format(
                strings[loc][step.narration.key]!,
                step.narration.params,
                VIEW_PARAMS[dir.slice(2)],
              );
              expect(text, `${preset.id}[${i}] ${loc} ${step.narration.key}`).not.toMatch(
                /\{\w+\}/,
              );
            }
        }
      }
      if (ran === 0) skipped.push(dir);
      else covered++;
    });
  }

  it('drives every lesson that has presets', () => {
    // A lesson with an unusual simulate() signature must get its call shape added to `candidates` above,
    // otherwise its narration would silently go unchecked.
    expect(skipped).toEqual([]);
    expect(covered).toBeGreaterThan(100);
  });
});

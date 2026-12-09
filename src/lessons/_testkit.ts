import { createRng } from '@/engine/rng';

/**
 * Shared helpers for tests that drive every lesson's engine generically (placeholders, interactive fuzz).
 * Engines have different signatures, so each preset is tried with a few common call shapes; a shape is
 * accepted only if the result is a trace whose narration keys all exist in the lesson's strings.
 */
export type Strings = Record<'en' | 'zh-TW', Record<string, string>>;
export type Params = Record<string, string | number> | undefined;
export interface Step {
  narration: { key: string; params?: Params };
}
export type Mod = Record<string, unknown>;

export const engines = import.meta.glob<Mod>(['./*/*/engine.ts', '!./_templates/**'], {
  eager: true,
});
export const presets = import.meta.glob<Mod>(['./*/*/presets.ts', '!./_templates/**'], {
  eager: true,
});
export const codeMods = import.meta.glob<{ code?: { marks: Record<string, unknown> } }>(
  ['./*/*/code.ts', '!./_templates/**'],
  { eager: true },
);
export const stringMods = import.meta.glob<{ strings: Strings }>(
  ['./*/*/strings.ts', '!./_templates/**'],
  {
    eager: true,
  },
);

export const dirOf = (p: string) => p.replace(/\/[^/]+$/, '');

/** Parameters the Lesson view (not the engine) adds when formatting narration. Keep this list short. */
export const VIEW_PARAMS: Record<string, string[]> = {
  'processes/context-switch': ['us'],
  'processes/scheduling-queues': ['m'],
};

export function format(template: string, params: Params, viewParams: string[] = []): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) =>
    params && k in params ? String(params[k]) : viewParams.includes(k) ? '·' : m,
  );
}

export function isTrace(x: unknown, strings: Strings): x is Step[] {
  return (
    Array.isArray(x) &&
    x.length > 0 &&
    x.every((s) => typeof s?.narration?.key === 'string' && s.narration.key in strings.en)
  );
}

/** Extra scalar choices the lesson's engine exports (MODES, SCENARIOS, ...), used as a second argument. */
export function exportedChoices(engine: Mod): unknown[] {
  return Object.entries(engine)
    .filter(
      ([k, v]) => /^[A-Z_]+S$/.test(k) && Array.isArray(v) && v.every((e) => typeof e === 'string'),
    )
    .flatMap(([, v]) => v as string[]);
}

export function candidates(engine: Mod, preset: Record<string, unknown>): unknown[][] {
  const out: unknown[][] = [];
  const sims = ['input', 'actions', 'ops', 'jobs'].filter((k) => k in preset);
  for (const k of sims) {
    out.push([preset[k]]);
    for (const c of [preset.mode, preset.scenario, preset.id, ...exportedChoices(engine)])
      if (c !== undefined) out.push([preset[k], c]);
    for (const c of [preset.mode, preset.scenario, ...exportedChoices(engine)])
      if (c !== undefined) out.push([c, preset[k]]);
  }
  out.push([preset.id], [preset]);
  // Presets whose fields are the engine's input (plus a method/mode chosen from the engine's lists),
  // a nested `graph`, or a (mode, crashAfter) pair.
  for (const c of exportedChoices(engine))
    out.push([{ ...preset, method: c }], [{ ...preset, mode: c }]);
  if ('graph' in preset) out.push([preset.graph]);
  if ('mode' in preset && 'crash' in preset) out.push([preset.mode, preset.crash]);
  for (const c of [preset.mode, ...exportedChoices(engine)])
    if (c !== undefined) out.push([preset.id, c]);
  return out;
}

/** A step with its code marks, as `lessonTraces` yields it. */
export type MarkedStep = Step & { marks?: readonly string[]; state?: unknown };

/**
 * Every trace a guard can get from a lesson's engine without its view: each preset, its actions
 * reversed, doubled and shuffled, and random mixes of all presets' actions (a refusal or a
 * one-item list often needs actions of two presets). Engines are called through `candidates`;
 * shapes that do not give a trace of this lesson's keys are skipped. Lessons without an engine,
 * presets or strings yield nothing.
 */
export function lessonTraces(
  dir: string,
): { strings: Strings; traces: () => Generator<MarkedStep[]> } | null {
  const engine = engines[`${dir}/engine.ts`];
  const list = presets[`${dir}/presets.ts`]?.PRESETS;
  const strings = stringMods[`${dir}/strings.ts`]?.strings;
  if (!engine || !strings || !Array.isArray(list)) return null;
  const simulate = Object.entries(engine).find(
    ([k, v]) => /^simulate/.test(k) && typeof v === 'function',
  )?.[1] as ((...a: unknown[]) => unknown) | undefined;
  if (!simulate) return null;
  const rows = list as Record<string, unknown>[];
  const pool = rows.flatMap((p) => (Array.isArray(p.actions) ? (p.actions as unknown[]) : []));
  const mixes = [3, 4, 5].map((seed) => {
    const rng = createRng(seed);
    return Array.from(
      { length: Math.min(30, pool.length * 2) },
      () => pool[rng.int(0, pool.length - 1)],
    );
  });
  const variantsOf = (actions: unknown[]) => {
    const out = [actions, [...actions].reverse(), [...actions, ...actions]];
    for (const seed of [1, 2]) {
      const rng = createRng(seed);
      const a = [...actions];
      for (let i = a.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      out.push(a);
    }
    return pool.length > 0 ? [...out, ...mixes] : out;
  };
  function* traces(): Generator<MarkedStep[]> {
    for (const preset of rows) {
      const variants = Array.isArray(preset.actions)
        ? variantsOf(preset.actions).map((actions) => ({ ...preset, actions }))
        : [preset];
      for (const p of variants)
        for (const args of candidates(engine!, p)) {
          let trace: unknown;
          try {
            trace = simulate!(...args);
          } catch {
            continue;
          }
          if (isTrace(trace, strings!)) yield trace as MarkedStep[];
        }
    }
  }
  return { strings, traces };
}

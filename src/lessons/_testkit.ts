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

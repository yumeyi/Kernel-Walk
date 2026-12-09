import { describe, expect, it } from 'vitest';
import { PUNCT_ALLOWED } from './punctuation.allow';
import { scanPunctuation, type PunctRule } from './punctuation.scan';

// View code (lesson TSX, shared components, site pages) and engines (narration params).
const sources = {
  ...import.meta.glob<string>(
    ['./*/*/*.tsx', './*/*/engine.ts', '!./_templates/**', '!./**/*.test.*'],
    {
      query: '?raw',
      import: 'default',
      eager: true,
    },
  ),
  ...import.meta.glob<string>(
    ['../components/*.tsx', '../app/**/*.tsx', '!../components/*.test.*', '!../app/**/*.test.*'],
    {
      query: '?raw',
      import: 'default',
      eager: true,
    },
  ),
};

/** `./cpu-scheduling/x/Stage.tsx` → `lessons/cpu-scheduling/x/Stage.tsx`, `../app/A.tsx` → `app/A.tsx`. */
const name = (path: string) => path.replace(/^\.\//, 'lessons/').replace(/^\.\.\//, '');

const found: Record<PunctRule, Map<string, string[]>> = { colon: new Map(), list: new Map() };
for (const [path, src] of Object.entries(sources))
  for (const h of scanPunctuation(src)) {
    const list = found[h.rule].get(name(path)) ?? [];
    list.push(`${h.line}: ${h.text}`);
    found[h.rule].set(name(path), list);
  }

describe.each(['colon', 'list'] as const)('locale punctuation: %s', (rule) => {
  const allowed = new Set(PUNCT_ALLOWED[rule]);

  it('no new hard-coded punctuation outside the allow-list', () => {
    const bad = [...found[rule]].filter(([file]) => !allowed.has(file));
    expect(Object.fromEntries(bad)).toEqual({});
  });

  it('every allow-listed file still offends (remove it from punctuation.allow.ts once fixed)', () => {
    expect([...allowed].filter((file) => !found[rule].has(file))).toEqual([]);
  });
});

describe('scanPunctuation', () => {
  const rules = (src: string) => scanPunctuation(src).map((h) => h.rule);

  it('finds a label followed by a hard-coded colon', () => {
    expect(rules(`<span>{t('cpu.mode')}: </span>`)).toEqual(['colon']);
    expect(rules(`{t('ws.set')}:{' '}`)).toEqual(['colon']);
    expect(rules('title={`${label}: ${v}`}')).toEqual(['colon']);
    expect(rules(`hint={t('m.flushes') + ': ' + n}`)).toEqual(['colon']);
    // a label with an object argument (Fix16 L-U25-04)
    expect(rules(`{t('input.label', { n: s.length })}: {input}`)).toEqual(['colon']);
  });

  it('ignores keys, object types and object literals', () => {
    expect(rules('usePlayer(n, `${epoch}:${n}`)')).toEqual([]);
    expect(rules('function f({ a }: Props) {')).toEqual([]);
    expect(rules(`const sup = { '-': '⁻', '1': '¹' };`)).toEqual([]);
  });

  it('finds a comma-joined list, not a bare comma key', () => {
    expect(rules(`{names.join(', ')}`)).toEqual(['list']);
    expect(rules(`const key = pids.join(',');`)).toEqual([]);
  });

  it('skips a line marked i18n-ok on it or on the line above', () => {
    expect(rules(`({state.work.join(', ')}) {/* i18n-ok: tuple */}`)).toEqual([]);
    expect(rules(`// i18n-ok: tuple\nconst vec = (a) => a.join(', ');`)).toEqual([]);
  });
});

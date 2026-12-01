import { describe, expect, it } from 'vitest';
import en from './en.json';
import zh from './zh-TW.json';
import { format, PLURAL_HEDGE_RE, stringTableProblems, translate } from './locales';
import { SIMPLIFIED_RE } from './simplified';

describe('UI messages', () => {
  it('en and zh-TW define the same keys and placeholders (`.one` variants optional)', () => {
    expect(stringTableProblems(en, zh)).toEqual([]);
  });

  it('English never hedges a count with (s); it gives a `.one` variant', () => {
    for (const [k, v] of Object.entries(en))
      expect(PLURAL_HEDGE_RE.test(v), `${k}: ${v}`).toBe(false);
  });

  it('the hedge check catches (s), (es) and (ies) but not code calls', () => {
    for (const v of ['1 block(s)', '2 process(es)', '{freed} copy(ies)'])
      expect(PLURAL_HEDGE_RE.test(v), v).toBe(true);
    expect(PLURAL_HEDGE_RE.test('strlen (s)')).toBe(false);
  });

  it('zh-TW contains no Simplified Chinese characters', () => {
    for (const [k, v] of Object.entries(zh))
      expect(SIMPLIFIED_RE.test(v), `${k}: ${v}`).toBe(false);
  });

  it('format substitutes params and keeps unknown placeholders visible', () => {
    expect(format('{a} and {b}', { a: 1 })).toBe('1 and {b}');
  });
});

describe('plural variants', () => {
  const table = { steps: '{n} steps', 'steps.one': '1 step', other: '{n} items' };

  it('uses `<key>.one` when n is the number 1', () => {
    expect(translate(table, 'steps', { n: 1 })).toBe('1 step');
    expect(translate(table, 'steps', { n: 2 })).toBe('2 steps');
    expect(translate(table, 'steps', { n: 0 })).toBe('0 steps');
    expect(translate(table, 'steps')).toBe('{n} steps');
  });

  it('does not treat the string "1" as singular', () => {
    expect(translate(table, 'steps', { n: '1' })).toBe('1 steps');
  });

  it('falls back to the base key when the locale has no `.one`', () => {
    expect(translate(table, 'other', { n: 1 })).toBe('1 items');
  });

  it('reports `.one` variants with extra placeholders or a base without {n}', () => {
    expect(
      stringTableProblems(
        { a: '{n} a', 'a.one': '{m} a', c: 'c', 'c.one': 'c' },
        { a: '{n} 個', c: 'c', d: 'y', 'd.one': 'x' },
      ),
    ).toEqual([
      'd: missing in en',
      'a.one (en): {m} is not in a',
      'c.one (en): c has no {n}',
      'd.one (zh-TW): d has no {n}',
    ]);
  });

  it('treats a `.one` key without a base (a state named “one”) as an ordinary key', () => {
    expect(stringTableProblems({ 'phil.one': 'x' }, { 'phil.one': 'y' })).toEqual([]);
    expect(stringTableProblems({ 'phil.one': 'x' }, {})).toEqual(['phil.one: missing in zh-TW']);
  });

  it('still reports missing base keys and placeholder mismatches', () => {
    expect(stringTableProblems({ a: '{n}', b: 'x' }, { a: '{m}', c: 'y' })).toEqual([
      'b: missing in zh-TW',
      'c: missing in en',
      'a: placeholders differ (en n / zh-TW m)',
    ]);
  });
});

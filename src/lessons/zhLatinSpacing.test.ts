import { describe, expect, it } from 'vitest';
import { translate, type Params } from '@/i18n/locales';
import { MESSAGES } from '@/i18n/messages';
import { dirOf, engines, lessonTraces } from './_testkit';

// Every file that holds zh-TW prose: MDX, string tables, quizzes, models, presets, System in Motion.
const files = import.meta.glob<string>(
  [
    './*/*/*.zh-TW.mdx',
    './*/*/*.ts',
    '../system/**/*.ts',
    '../i18n/glossary.ts',
    '!./_templates/**',
    '!./**/*.test.*',
    '!../system/**/*.test.*',
  ],
  { query: '?raw', import: 'default', eager: true },
);

/**
 * Fix7: zh-TW puts a space between a Latin word and a Chinese character (「cache line 是」,
 * 「的 ISR」); two narrations and a quiz had none.
 */
/**
 * Fix16 L-U19-06: a Chinese phrase ends with the full-width 「！」／「？」, not the half-width one
 * (「DMA 中止!」). Tuples such as ⟨物件, 權利⟩ keep their commas, so only ! and ? are checked.
 */
const HALF_BANG_PENDING: Record<string, string> = {};
describe('zh-TW ends a Chinese phrase with full-width ！／？', () => {
  const bang = (path: string) => files[path]!.match(/[一-鿿][!?]/g) ?? [];
  it.each(Object.keys(files).filter((p) => !(p in HALF_BANG_PENDING)))('%s', (path) =>
    expect(bang(path)).toEqual([]),
  );
  it.fails.each(Object.keys(HALF_BANG_PENDING))('%s (pending)', (path) =>
    expect(bang(path)).toEqual([]),
  );
});

describe('zh-TW Latin/Chinese spacing', () => {
  it.each(Object.keys(files))('%s separates Latin words from Chinese characters', (path) => {
    const src = files[path]!;
    expect(src.match(/[A-Za-z]{2,}[一-鿿]|[一-鿿][A-Za-z]{2,}/g) ?? []).toEqual([]);
  });
});

/**
 * Fix16 C7 (L-U10-06, L-U14-02, L-U19-06, L-U24-04, L-U25-04, L-U28-03 …): the checks above read the
 * templates, so a parameter that brings its own spacing or punctuation slipped through. Here every
 * zh narration of every engine trace (see `lessonTraces`) is rendered with its parameters, then:
 * - `cjkSpace`: no space between two Chinese characters;
 * - `latin`: a space between a Latin word and a Chinese character;
 * - `halfPunct`: no half-width , ; : ! ? right after a Chinese character.
 * Lessons still to fix run with it.fails (pending, by group); a fixed lesson makes that fail.
 */
const ZH_RENDER_RULES: Record<string, RegExp> = {
  cjkSpace: /[一-鿿。，、：；）] +[一-鿿（]/,
  latin: /[A-Za-z]{2,}[一-鿿]|[一-鿿][A-Za-z]{2,}/,
  halfPunct: /[一-鿿][,;:!?](?=\s|$|[一-鿿])/,
};

const ZH_RENDER_PENDING: Record<string, string> = {};

/** Parameters the view turns into words (`t(\`<prefix>.\${value}\`)`) before formatting. */
const VIEW_WORDS: Record<string, Record<string, string>> = {
  'io-systems/io-methods': { method: 'method' },
  'processes/context-switch': { kind: 'word' },
  'protection/protection-domains': { target: 'target', gate: 'gate' },
  'protection/rbac-mac': { perm: 'perm' },
};

function zhRenderProblems(dir: string): string[] {
  const lesson = lessonTraces(dir);
  if (!lesson) return [];
  const zh = lesson.strings['zh-TW'];
  const words = VIEW_WORDS[dir.slice(2)] ?? {};
  const asShown = (params: Params): Params => {
    if (!params) return params;
    const out = { ...params };
    for (const [k, prefix] of Object.entries(words))
      if (typeof out[k] === 'string') out[k] = zh[`${prefix}.${out[k]}`] ?? out[k];
    return out;
  };
  const bad = new Set<string>();
  for (const trace of lesson.traces())
    for (const s of trace) {
      const text = translate(
        zh,
        s.narration.key,
        asShown(s.narration.params as Params),
        MESSAGES['zh-TW']['punct.list'],
      );
      const prose = text.replace(/`[^`]*`/g, '·');
      for (const [rule, re] of Object.entries(ZH_RENDER_RULES)) {
        const m = prose.match(re);
        if (m) bad.add(`${rule} ${s.narration.key}: ${m[0]}`);
      }
    }
  return [...bad].sort();
}

describe('zh-TW narration with its parameters filled in', () => {
  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const id = dir.slice(2);
    if (id in ZH_RENDER_PENDING)
      it.fails(`${id} (pending)`, () => expect(zhRenderProblems(dir)).toEqual([]));
    else it(id, () => expect(zhRenderProblems(dir)).toEqual([]));
  }
});

import { describe, expect, it } from 'vitest';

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
describe('zh-TW Latin/Chinese spacing', () => {
  it.each(Object.keys(files))('%s separates Latin words from Chinese characters', (path) => {
    const src = files[path]!;
    expect(src.match(/[A-Za-z]{2,}[一-鿿]|[一-鿿][A-Za-z]{2,}/g) ?? []).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';

const enMdx = import.meta.glob<string>(['./*/*/{content,conventions}.en.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Strip inline code and tags, where "a.B" is legitimate (java.util.Foo, file names). */
const prose = (text: string) =>
  text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, 'CODE')
    .replace(/<[^>]+\/>/g, 'LINK')
    .replace(/<[^>]+>/g, '');

describe('English lesson prose', () => {
  it.each(Object.keys(enMdx))('%s has a space after every sentence end', (path) => {
    // Regression: revocation conventions read "entry.The textbook".
    expect(prose(enMdx[path] ?? '').match(/[a-z’)]\.[A-Z][a-z]+/g) ?? []).toEqual([]);
  });

  it.each(Object.keys(enMdx))('%s has no space before a semicolon', (path) => {
    expect(prose(enMdx[path] ?? '').match(/\w ;/g) ?? []).toEqual([]);
  });
});

const lessonSources = import.meta.glob<string>(
  ['./*/*/*.{ts,tsx,mdx}', '!./_templates/**', '!./**/*.test.*'],
  { query: '?raw', import: 'default', eager: true },
);

describe('zh-TW lesson wording', () => {
  it('never doubles 核心 (os-case-studies once named a box “Mach 微核心核心”)', () => {
    const hits = Object.entries(lessonSources).flatMap(([path, src]) =>
      (src.match(/.{0,8}核心核心.{0,8}/g) ?? []).map((m) => `${path}: ${m}`),
    );
    expect(hits).toEqual([]);
  });
});

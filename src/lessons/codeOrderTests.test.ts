import { describe, expect, it } from 'vitest';

/**
 * A test that pins the order of statements in a lesson's code listing (`a.indexOf(x) < a.indexOf(y)`)
 * must also run the engine in the same `it`, so the order it expects comes from what the simulation
 * does. Fix5 rewrote the cow-log-structured-fs cleaner as “append, then free” and added a test that
 * asserted exactly that text; the engine frees first, and the wrong order stayed locked in until Fix8
 * (CLAUDE.md: the engine and `code.ts` are one rule).
 */
const tests = import.meta.glob<string>(
  ['./*/*/*.test.ts', './*/*/*.test.tsx', '!./_templates/**'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

/** `it(...)` blocks of a test file, by their title. */
function blocks(src: string): { title: string; body: string }[] {
  const starts = [...src.matchAll(/\bit\(\s*(['"`])(.*?)\1/g)];
  return starts.map((m, i) => ({
    title: m[2]!,
    body: src.slice(m.index, starts[i + 1]?.index ?? src.length),
  }));
}

const ORDER_RE =
  /indexOf\([^)]*\)\s*\)\s*\.toBe(?:Less|Greater)Than|toBe(?:Less|Greater)Than\(\s*[\w.]+\.indexOf\(/;
const CODE_RE = /\bcode(?:\.code)?\b|\bcodeFor\(/;
const ENGINE_RE = /\bsimulate\w*\(|\brun[A-Z]\w*\(/;

export function codeOrderWithoutEngine(file: string, src: string): string[] {
  return blocks(src)
    .filter((b) => ORDER_RE.test(b.body) && CODE_RE.test(b.body) && !ENGINE_RE.test(b.body))
    .map((b) => `${file}: ${b.title}`);
}

describe('tests that pin code-listing order also run the engine', () => {
  it('every such test simulates the scenario whose order it checks', () => {
    const bad = Object.entries(tests).flatMap(([path, src]) =>
      codeOrderWithoutEngine(path.slice(2), src),
    );
    expect(bad).toEqual([]);
  });

  it('catches the Fix5 cow-lfs test and accepts one that runs the engine', () => {
    const fix5 = `it('the cleaner re-appends before freeing', () => {
    const body = code.code.slice(code.code.indexOf('void clean_one_segment'));
    expect(body.indexOf('lfs_write')).toBeLessThan(body.indexOf('free_segment'));
  });`;
    expect(codeOrderWithoutEngine('t', fix5)).toEqual(['t: the cleaner re-appends before freeing']);
    const withEngine = fix5.replace('const body', "simulate(writes, 'lfs');\n    const body");
    expect(codeOrderWithoutEngine('t', withEngine)).toEqual([]);
    // an order check on trace data, not on the listing, is not this rule
    expect(
      codeOrderWithoutEngine(
        't',
        `it('x', () => { expect(k.indexOf('a')).toBeLessThan(k.indexOf('b')); });`,
      ),
    ).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { stepPhrases } from './stepClaims.scan';

const texts = import.meta.glob<string>(
  ['./*/*/{content,conventions}.*.mdx', './*/*/quiz.ts', '!./_templates/**'],
  { query: '?raw', import: 'default', eager: true },
);
const tests = import.meta.glob<string>(
  ['./*/*/*.test.ts', './*/*/*.test.tsx', '!./_templates/**'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

const ENGINE_RE = /\bsimulate\w*\(|\brun[A-Z]\w*\(|\bverify\(/;

/**
 * Functions the test file imports from the lesson's own logic modules (`./engine`, `./model`,
 * `./array` …; not presets, quiz or strings). Calling one counts as running the engine for lessons
 * whose model is not a `simulate` trace.
 */
function lessonFunctions(src: string): string[] {
  return [
    ...src.matchAll(/import \{([^}]+)\} from '\.\/(?!presets|quiz|strings)[\w-]+';/g),
  ].flatMap((m) =>
    m[1]!
      .split(',')
      .map((n) => n.trim().replace(/^type\s+.*/, ''))
      .filter(Boolean),
  );
}

/** `file → phrase` pairs a test checks: `quoted(file, phrase)` inside an `it` that runs the engine. */
export function checkedClaims(src: string): { key: string; engine: boolean }[] {
  const called = lessonFunctions(src).map((n) => new RegExp(String.raw`\b${n}\(`));
  const starts = [...src.matchAll(/\bit\(\s*(['"`])/g)].map((m) => m.index);
  return starts.flatMap((start, i) => {
    const body = src.slice(start, starts[i + 1] ?? src.length);
    const engine = ENGINE_RE.test(body) || called.some((re) => re.test(body));
    return [...body.matchAll(/\bquoted\(\s*'([^']+)',\s*'([^']+)'\s*\)/g)].map((m) => ({
      key: `${m[1]} ${m[2]!.toLowerCase()}`,
      engine,
    }));
  });
}

const quotedNow = Object.entries(texts).flatMap(([path, src]) =>
  stepPhrases(path.slice(2), src).map((p) => `${path.slice(2)} ${p}`),
);
const checks = Object.values(tests).flatMap(checkedClaims);
const checked = new Set(checks.filter((c) => c.engine).map((c) => c.key));

describe('a step, tick or time quoted in lesson text is checked against the engine', () => {
  it('every quoted number has a test that runs the engine (quoted() in that it)', () => {
    expect(quotedNow.filter((k) => !checked.has(k))).toEqual([]);
  });

  it('quoted() is only used next to an engine run', () => {
    expect(checks.filter((c) => !c.engine).map((c) => c.key)).toEqual([]);
  });

  it('counts a call to a function the test imports from the lesson’s model as an engine run', () => {
    const t = (imp: string, body: string) =>
      checkedClaims(`${imp}\nit('x', () => { quoted('a/b/quiz.ts', 't = 1'); ${body} });`)[0]!
        .engine;
    expect(t("import { timelineMetrics } from './model';", 'timelineMetrics(1, []);')).toBe(true);
    expect(t("import { PRESETS } from './presets';", 'PRESETS.length;')).toBe(false);
    expect(t("import { simulate } from './engine';", 'expect(1).toBe(1);')).toBe(false);
  });

  it('reads the quoted numbers of the Fix8 Peterson sentence', () => {
    expect(
      stepPhrases(
        'x/y/content.en.mdx',
        'try the same alternating schedule for six steps: after four steps both flags are up (`step 9` in code)',
      ),
    ).toEqual(['six steps', 'four steps']);
    expect(
      stepPhrases('x/y/content.zh-TW.mdx', '走完四步時兩個旗子都已舉起，每一步都自旋'),
    ).toEqual(['走完四步']);
  });

  it('skips headings, durations and references to the page’s own numbered list', () => {
    const en = (s: string) => stepPhrases('x/y/content.en.mdx', s);
    const zh = (s: string) => stepPhrases('x/y/content.zh-TW.mdx', s);
    expect(en('## Three steps from source to process\n\nText.')).toEqual([]);
    expect(en('device time 10 µs per byte; copy time 1–6 ms')).toEqual([]);
    expect(zh('執行時間 6 以上的工作；裝置時間 1–15 ms')).toEqual([]);
    // an algorithm's numbered steps, referred to forward, backward or as “above”
    expect(en('1. Start.\n2. Find one. If none, go to step 4.\n3. Loop.\n4. Done.')).toEqual([]);
    expect(zh('1. 開始。\n2. 找不到就跳到第 4 步。\n3. 回到第 2 步。\n4. 結束。')).toEqual([]);
    expect(en('the handshake: (1) poll, (2) write.\n\nInstead of spinning in step 1')).toEqual([]);
    expect(en('## A\n\n1. a\n2. b\n\n## B\n\nas in step 2 above')).toEqual([]);
    // still a claim: a list in another section, a step past the list, a moment in time
    expect(en('## A\n\n1. a\n2. b\n\n## Try\n\nscrub to step 2')).toEqual(['step 2']);
    expect(en('1. a\n2. b\n\nwatch step 5')).toEqual(['step 5']);
    expect(zh('L 在時間 10 釋放鎖，截止時間 16')).toEqual(['時間 10', '時間 16']);
  });
});

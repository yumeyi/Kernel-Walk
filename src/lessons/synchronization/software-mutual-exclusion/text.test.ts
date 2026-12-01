import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { inCS, procStatus, simulate } from './engine';

describe('software-mutual-exclusion lesson text', () => {
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });
  it('Fix8: the Peterson schedule in Try this is long enough to show turn at work', () => {
    const t = simulate(
      [0, 1, 0, 1, 0, 1].map((p) => ({ proc: p as 0 | 1 })),
      'peterson',
    );
    const after = (k: number) => t[k]!.state;
    expect([inCS(after(4), 0), inCS(after(4), 1)]).toEqual([false, false]);
    expect(inCS(after(6), 0)).toBe(true); // turn = 0, so P0 enters
    expect(inCS(after(6), 1)).toBe(false); // and P1 waits
    expect(procStatus(after(6), 1)).not.toBe(procStatus(after(6), 0));
    expect(content_en).toContain('(P0, P1, P0, P1, P0, P1)');
    expect(content_zh).toContain('（P0、P1、P0、P1、P0、P1）');
  });
  it('Fix9: Try this says when the flags go up and when turn is written', () => {
    const t = simulate(
      [0, 1, 0, 1].map((p) => ({ proc: p as 0 | 1 })),
      'peterson',
    );
    expect([t[2]!.state.vars.flag0, t[2]!.state.vars.flag1]).toEqual([1, 1]);
    expect(t[3]!.state.vars.turn).toBe(1); // P0 wrote turn = j
    expect(t[4]!.state.vars.turn).toBe(0); // then P1 wrote turn = 0
    expect(content_en).toContain('both flags are up after step 2');
    expect(content_zh).toContain('第 2 步時兩個旗子都已舉起');
  });

  it('Fix10 L-software-mutual-exclusion-01: a step is one line; a while test reads its variables in one step', () => {
    expect(content_en).not.toContain('exactly one such access');
    expect(content_en).toContain('a `while` test reads its variables in that one step');
    expect(content_zh).toContain('`while` 條件中的變數在這一步內讀取');
    expect(conventionsEnFix6).toContain('Each step executes one line of the listing');
    expect(conventionsZhFix6).toContain('每一步執行程式中的一行');
  });
});

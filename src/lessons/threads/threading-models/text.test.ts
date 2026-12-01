import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('threading-models lesson text', () => {
  it('Fix5: idle cores are CPU 核心', () => {
    expect(content_zh).toContain('而 CPU 核心卻是閒置的');
  });
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });

  it('Fix7: zh narration says 單位時間, not tick', () => {
    for (const v of Object.values(strings['zh-TW'])) expect(v).not.toMatch(/\btick\b/);
  });

  it('Fix14 U03 doubt 3: conventions state that a step is one tick and its event happens at the end', () => {
    expect(conventionsEnFix6).toContain('Each step covers one tick [a, b), narrated as “t = a–b”');
    expect(conventionsEnFix6).toContain('happens at the end of that tick');
    expect(conventionsZhFix6).toContain('每一步代表一個單位時間 [a, b)，旁白寫成「t = a–b」');
    expect(conventionsZhFix6).toContain('發生在該單位結束時');
  });
});

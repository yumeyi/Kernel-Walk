import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';

describe('address-spaces lesson text', () => {
  it('Fix5: the base/limit drawing protects but does not relocate', () => {
    expect(content_en).toContain('nothing is relocated');
    expect(content_en).not.toContain('which is equivalent)');
  });
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });

  it('Fix7: expand TLB at its first use', () => {
    expect(fix7_content_en_mdx).toContain('TLB (translation look-aside buffer)');
    expect(fix7_content_zh_TW_mdx).toContain('<Term id="tlb" first also="TLB" />');
  });
  it('Fix8: an out-of-range address never reaches physical memory', () => {
    expect(conventionsEnFix6).toContain('without accessing physical memory');
    expect(conventionsZhFix6).toContain('而不存取實體記憶體');
  });
});

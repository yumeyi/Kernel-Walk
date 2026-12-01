import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { strings } from './strings';

describe('frame-allocation lesson text', () => {
  it('Fix7: the resident column is a percentage, and its header says so', () => {
    expect(strings.en['col.resident']).toBe('Share of pages resident');
    expect(strings['zh-TW']['col.resident']).toBe('可常駐的 page 比例');
  });

  it('Fix7: NUMA is a glossary term at its first use', () => {
    expect(content_en).toContain('per <Term id="numa" /> (non-uniform memory access) node');
    expect(content_zh).toContain('依<Term id="numa" first />節點');
  });

  it('Fix10: the proportional example does not round 3.252… and 46.748… to two decimals', () => {
    expect((8 * 50) / 123).toBeCloseTo(3.252, 3);
    expect((115 * 50) / 123).toBeCloseTo(46.748, 3);
    for (const s of [content_en, content_zh, quiz]) {
      expect(s).not.toMatch(/⌊3\.25⌋|⌊46\.75⌋/);
      expect(s).toContain('⌊3.252…⌋ = 3');
      expect(s).toContain('⌊46.748…⌋ = 46');
    }
  });

  it('Fix13 U08 question 1: the order and the lending rule are the calculator’s, not a cited real allocator’s', () => {
    expect(content_en).not.toContain('Real allocators add two corrections');
    expect(content_en).toContain(
      'The calculator adds two corrections that any real allocator also needs',
    );
    expect(content_zh).not.toContain('實際的配置器還會依序做兩項修正');
    expect(content_zh).toContain('計算器加上兩項真實配置器也需要的修正');
  });
});

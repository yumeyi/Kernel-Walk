import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { idxCode } from './code';
import { cost, geometry } from './engine';
import { strings } from './strings';

describe('access-methods lesson text', () => {
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });

  it('Fix7: no simulator variable names, even with a value inside the backticks', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/indexFanout/);
  });

  it('Fix7: zh says it is the indexed cost that grows logarithmically with n', () => {
    expect(content_zh).toContain('隨檔案大小 *n* 以對數成長的是索引存取的成本');
    expect(content_zh).not.toContain('以對數成長的是檔案大小');
  });

  it('Fix7: expand ISAM and VSAM', () => {
    expect(content_en).toContain('indexed sequential access method');
    expect(content_en).toContain('Virtual Storage Access Method');
    expect(content_zh).toContain('indexed sequential access method');
  });
  it('Fix8: idx.c searches only the entries in use; the default last index block has 1', () => {
    const g = geometry({ method: 'indexed', n: 100, b: 4, k: 75 });
    expect(g.dataBlocks - (g.indexBlocks - 1) * 8).toBe(1);
    expect(idxCode.code).toContain('int i = ib.count - 1;');
    expect(idxCode.code).not.toContain('int i = FANOUT - 1;');
    expect(conventionsEnFix6).toContain('so it may have fewer');
    expect(conventionsZhFix6).toContain('可能不滿 8 個');
  });
  it('Fix8: zh says 二分搜尋, not 二元搜尋', () => {
    expect(content_zh + JSON.stringify(strings['zh-TW'])).not.toContain('二元搜尋');
  });

  it('Fix10 L-access-methods-01: Try this gives the indexed bound ⌊log₂ ib⌋ + 2, true for every k', () => {
    for (const [n, b] of [
      [100, 4],
      [512, 1],
      [200, 1],
      [64, 1],
    ] as const) {
      const ib = geometry({ method: 'indexed', n, b, k: 1 }).indexBlocks;
      const costs = Array.from(
        { length: n },
        (_, i) => cost({ method: 'indexed', n, b, k: i + 1 }).indexed,
      );
      expect(Math.max(...costs)).toBe(Math.floor(Math.log2(ib)) + 2);
    }
    expect(content_en).toContain('at most ⌊log₂ (index blocks)⌋ + 2');
    expect(content_en).not.toContain('going up or down by one');
    expect(content_zh).toContain('最多是 ⌊log₂（索引區塊數）⌋ + 2 次');
    expect(content_zh).not.toContain('增減一次');
  });

  it('Fix14 L-access-methods-01: a short read of the last data block is not a failure', () => {
    expect(idxCode.code).toContain('* (off_t)BLOCK) > 0 ? 0 : -1;');
    expect(idxCode.code).not.toContain('* (off_t)BLOCK) == BLOCK ? 0 : -1;');
  });

  it('Fix16 L-U20-03: the tip slides k on the Inputs tab, where the slider is', () => {
    expect(content_en).toContain('On the **Inputs** tab, slide *k*');
    expect(content_en).not.toContain('open the **Cost comparison** tab and slide');
    expect(content_zh).toContain('在「輸入」頁籤把 *k* 從 1 拉到最後一筆');
    expect(content_zh).not.toContain('開啟「成本比較」頁籤，把 *k*');
  });
});

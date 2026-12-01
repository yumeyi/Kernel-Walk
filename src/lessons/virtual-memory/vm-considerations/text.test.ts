import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { countFaults } from './array';

describe('vm-considerations lesson text', () => {
  it('Fix6: column order multiplies faults by the number of columns, not rows', () => {
    expect(content_en).toContain('as many times more faults as there are columns');
    expect(content_en).not.toContain('as there are rows');
    expect(content_zh).toContain('逐列的「欄數」倍');
    expect(content_zh).not.toContain('「列數」倍');
  });

  it('Fix7: conventions do not name the simulator’s totals variable', () => {
    expect(conventions_en).not.toContain('`totals`');
  });
  it('Fix8/Fix10: expand MMU and IOMMU, each outside another parenthesis', () => {
    expect(fix8_content_en).toContain(
      'without the MMU (memory-management unit). Only an IOMMU (I/O memory management unit)',
    );
    expect(fix8_content_zh).toContain(
      'MMU（memory-management unit，記憶體管理單元）。只有系統具備 IOMMU（I/O memory management unit，I/O 記憶體管理單元）',
    );
  });
  it('Fix10: the column-order factor is capped by the elements per page', () => {
    const f = (rows: number, cols: number, pageBytes: number, order: 'row' | 'col') =>
      countFaults({ rows, cols, pageBytes, frames: 1, order }).faults;
    // 16×32 ints, 64 B pages (16 per page): 32 columns, but the factor is 16
    expect(f(16, 32, 64, 'col') / f(16, 32, 64, 'row')).toBe(16);
    expect(content_en).not.toContain('that is, elements in one page-sized row');
    expect(content_en).toContain('up to the number of elements that fit in one page');
    expect(content_zh).toContain('但最多是一頁能放的元素數');
  });
  it('Fix9: zh says THP maps large regions with huge pages, without 支撐', () => {
    expect(content_zh).toContain('自動用 huge page 映射大塊區域');
    expect(content_zh).not.toContain('支撐');
  });

  it('Fix13 L-vm-considerations-01: mlock() prevents swapping, not migration, so it is not a DMA pin', () => {
    expect(content_en).not.toContain('User programs can request it with calls such as `mlock()`');
    expect(content_en).toContain('that prevents swapping but not migration');
    expect(content_zh).not.toContain('之類的呼叫要求鎖定');
    expect(content_zh).toContain('這能防止換出，但 page 仍可能被遷移');
  });
});

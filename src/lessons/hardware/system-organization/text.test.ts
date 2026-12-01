import { describe, expect, it } from 'vitest';
import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';

describe('system-organization lesson text', () => {
  it('Fix8: expand IOMMU', () => {
    expect(fix8_content_en).toContain(
      'a system with an **IOMMU** (I/O memory management unit) translates',
    );
    expect(fix8_content_zh).toContain('有 **IOMMU**（I/O memory management unit）的系統會');
  });
  it('Fix10 L-x3-04: the io-methods link uses its title', () => {
    expect(fix8_content_en).toContain('>Polling, Interrupts and DMA</LessonLink>');
    expect(fix8_content_zh).toContain('>輪詢、中斷與 DMA</LessonLink>');
  });
});

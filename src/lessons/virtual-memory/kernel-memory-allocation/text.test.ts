import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('kernel-memory-allocation lesson text', () => {
  it('Fix10: DMA is spelled out, outside any other parenthesis in zh-TW', () => {
    expect(contentEn).toContain('a DMA (direct memory access) buffer');
    expect(contentZh).toContain('例如 DMA（direct memory access，直接記憶體存取）緩衝區');
    expect(contentZh).not.toContain('（DMA 緩衝區');
  });

  it('Fix13 L-kernel-memory-allocation-01: SLUB frees an empty slab at once unless partial slabs are few', () => {
    expect(contentEn).toContain('but it does not hoard empty slabs');
    expect(contentEn).toContain('fewer than `min_partial` (5–10) partial slabs');
    expect(contentZh).toContain('但不會囤積空 slab');
    expect(contentZh).toContain('partial slab 少於 `min_partial`（5–10）個');
  });

  it('Fix13 L-kernel-memory-allocation-02: zh names the failing 128 KB request', () => {
    expect(contentZh).toContain('即使總空閒量剛好有 128 KB，128 KB 的請求仍然失敗');
    expect(contentZh).not.toContain('這個請求仍然失敗');
  });
});

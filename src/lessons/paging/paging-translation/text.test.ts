import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('paging-translation lesson text', () => {
  it('Fix10: the 36-bit page number is tied to 48-bit (4-level) addresses; 45 bits with 5 levels', () => {
    expect(contentEn).toContain(
      'a 48-bit virtual address (4-level paging) has a 12-bit offset and a 36-bit page number (45 bits with 5-level paging)',
    );
    expect(contentZh).toContain('48 位元的虛擬位址');
    expect(contentZh).toContain('36 位元的 page number（5 層 paging 時為 45 位元）');
  });
});

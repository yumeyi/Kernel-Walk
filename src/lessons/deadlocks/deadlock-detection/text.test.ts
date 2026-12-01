import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('deadlock-detection lesson text', () => {
  it('Fix7: conventions state how an impossible Request is capped', () => {
    expect(conventions_en).toContain('is cut down to that amount');
    expect(conventions_zh).toContain('會被截到這個上限');
  });

  it('Fix13 U06-2: databases do not all abort the cheapest transaction', () => {
    expect(content_en).not.toContain('abort the cheapest transaction');
    expect(content_en).toContain('abort one transaction in the cycle (InnoDB picks a small one)');
    expect(content_zh).not.toContain('成本最低的交易');
    expect(content_zh).toContain('並中止環中的一筆交易（InnoDB 會挑較小的）');
  });
});

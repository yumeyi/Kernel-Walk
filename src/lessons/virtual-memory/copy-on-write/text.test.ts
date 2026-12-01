import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('copy-on-write lesson text', () => {
  it('Fix13 M-page-protection-sharing-01 / L-copy-on-write-01: a COW write is a page fault, not a second kind of exception', () => {
    expect(contentEn).toContain(
      'raises a protection fault (a page fault flagged as a protection violation)',
    );
    expect(contentZh).toContain('（protection fault，也就是標記為保護違規的 page fault）');
    for (const lang of ['en', 'zh-TW'] as const) {
      const s = strings[lang];
      for (const k of ['predict.zero', 'predict.cow', 'predict.segv'] as const) {
        expect(s[k]).toMatch(/^Page fault/);
      }
      expect(s['predict.cow']).not.toMatch(/Protection fault|保護錯誤/);
      expect(s['predict.segv']).not.toMatch(/Protection fault|保護錯誤/);
    }
    expect(strings.en['predict.zero']).toContain('(not present)');
    expect(strings.en['predict.cow']).toContain('(write to read-only)');
    expect(strings['zh-TW']['predict.cow']).toContain('（寫入唯讀）');
  });
});

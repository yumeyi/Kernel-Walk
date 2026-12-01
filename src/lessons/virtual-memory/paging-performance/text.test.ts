import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';

describe('paging-performance lesson text', () => {
  it('Fix7: the dirty page that doubles pft is the victim, as zh already says', () => {
    expect(content_en).toContain('If the victim page chosen for replacement is dirty');
  });

  it('Fix10: zh spells TLB out like en; EAT is expanded once, at the formula', () => {
    expect(content_zh).toContain('TLB（translation look-aside buffer，轉譯後備緩衝區）未命中');
    expect(content_zh).not.toContain('TLB 未命中（TLB miss）');
    expect(content_en).toContain('**effective access time** (EAT)');
    expect(content_zh).toContain('**有效存取時間**（effective access time，EAT）');
    expect(content_en + content_zh).not.toMatch(/EAT[（(]effective/);
  });
  it('Fix14 L-paging-performance-01: p · pft is not “thousands of times” ma in this lesson (25× in the disk example)', () => {
    const text = JSON.stringify(quiz);
    expect(text).not.toMatch(/thousands of times larger than ma|比 ma 大上數千倍/);
    expect(text).toContain('pft is tens of thousands of times ma');
    expect(text).toContain('pft 是 ma 的數萬倍');
  });
});

import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('multiprocessor-scheduling lesson text', () => {
  it('Fix13 L-multiprocessor-scheduling-01: Windows 8.1+ shares ready queues between processors', () => {
    expect(contentEn).not.toContain('Windows uses per-processor ready queues with');
    expect(contentEn).toContain(
      'Windows (since 8.1) combines per-processor ready queues for affinitized threads with ready queues shared by small groups of processors',
    );
    expect(contentZh).not.toContain('Windows 為每顆邏輯核心維護就緒佇列');
    expect(contentZh).toContain(
      'Windows（8.1 起）對綁定處理器的執行緒使用每顆處理器各自的就緒佇列',
    );
    expect(contentZh).toContain('數顆處理器共用的就緒佇列');
    expect(contentZh).toContain('親和遮罩');
  });
});

import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { residentMB } from './engine';

describe('swapping lesson text', () => {
  it('Fix10: SSD is spelled out at its first use in both locales', () => {
    expect(contentEn).toContain('a disk or an SSD (solid-state drive)');
    expect(contentZh).toContain('SSD（solid-state drive，固態硬碟）');
  });

  it('Fix5: demand paging, not paging, lifts the whole-process limit', () => {
    expect(quiz).toContain('Demand paging (virtual memory)');
  });

  it('Fix6: zh-TW dispatcher is 派送器, not 排程器', () => {
    expect(contentZh).toContain('在這個模型中，<Term id="dispatcher" first />就是等著傳輸完成');
  });

  it('Fix7: conventions give the working-set rounding, with the engine’s numbers', () => {
    expect(residentMB(50, 'page')).toBe(13);
    expect(residentMB(150, 'page')).toBe(38);
    expect(residentMB(2, 'page')).toBe(1);
    expect(conventions_en).toContain('a 50 MB process needs 13 MB, a 150 MB one 38 MB');
    expect(conventions_zh).toContain('50 MB 的行程需要 13 MB，150 MB 的需要 38 MB');
  });
  it('Fix9: zh says a file-backed page has a file, not that a file 支撐 it', () => {
    expect(contentZh).toContain('而且有對應檔案的');
    expect(contentZh).not.toContain('支撐');
  });
});

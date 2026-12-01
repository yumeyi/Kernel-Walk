import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('proportional-share lesson text', () => {
  it('Fix5: a late-joining process does not start at pass 0', () => {
    expect(content_en).toContain('must not start at `pass = 0`');
    expect(content_zh).toContain('不能從 `pass = 0` 出發');
  });

  it('Fix7: conventions describe the ticket draw without the totalTickets variable', () => {
    for (const text of [conventions_en, conventions_zh]) expect(text).not.toContain('totalTickets');
  });

  it('Fix10 L-proportional-share-01: enterprise kernels are not mainframes', () => {
    expect(content_zh).toContain('**虛擬化（virtualization）平台與企業級作業系統**');
    expect(content_zh).not.toContain('大型主機');
  });
});

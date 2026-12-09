import { describe, expect, it } from 'vitest';
import convZh from './conventions.zh-TW.mdx?raw';
import { strings } from './strings';

describe('hashed-inverted-page-tables lesson text', () => {
  it('Fix8: a failed lookup is shown as a page fault, as in the rest of the chapter', () => {
    expect(strings['zh-TW']['res.fault']).toContain('→ page fault（');
    expect(strings['zh-TW']['res.fault']).not.toContain('→ 錯誤');
  });

  it('Fix16 L-U14-03: zh conventions name the modes as the tabs do', () => {
    expect(convZh).not.toMatch(/雜湊模式|反轉模式/);
    expect(convZh).toContain('Hashed page table 模式');
    expect(convZh).toContain('inverted page table 模式');
  });
});

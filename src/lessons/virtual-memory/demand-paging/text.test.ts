import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import convEn from './conventions.en.mdx?raw';
import convZh from './conventions.zh-TW.mdx?raw';
import { strings } from './strings';

describe('demand-paging lesson text', () => {
  it('Fix6: dirty pages are backed by a file or swap, not the other way round', () => {
    expect(contentEn).toContain('Dirty pages backed by a file or by swap space');
    expect(contentEn).not.toContain('pages that back a file');
    expect(contentZh).toContain('以檔案或交換空間為後備的已修改 page');
    expect(contentZh).not.toContain('作為檔案或交換空間後備');
  });
  it('Fix14 L-demand-paging-01: auto-increment is hard to restart for its side effect, not for touching many bytes', () => {
    expect(contentEn).not.toContain('Instructions that touch many bytes');
    expect(contentEn).toContain(
      'those with side effects before the fault (auto-increment or auto-decrement addressing changes a register)',
    );
    expect(contentZh).not.toContain('會碰到許多位元組的指令');
    expect(contentZh).toContain('在錯誤發生前就有副作用的指令（自動遞增或遞減定址會先改暫存器）');
  });

  it('Fix16 L-U16-03: the free-frame list is used, so the conventions do not say it is left out', () => {
    expect(convEn).toContain('The free-frame list is not drawn');
    expect(convZh).toContain('free-frame list 不另外畫出');
  });

  it('Fix16 L-U16-04: zh says an illegal reference is not a missing page, as en does', () => {
    expect(strings['zh-TW']['step.illegal']).toContain('而不是 page 不在記憶體中');
    expect(strings['zh-TW']['step.illegal']).not.toContain('而不是一般的 page fault');
  });
});

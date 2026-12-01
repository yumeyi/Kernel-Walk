import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';

describe('address-binding lesson text', () => {
  it('Fix7: expand TLB and ASLR at their first use', () => {
    expect(fix7_content_en_mdx).toContain('TLB (translation look-aside buffer)');
    expect(fix7_content_en_mdx).toContain('(address space layout randomization, ASLR)');
    expect(fix7_content_zh_TW_mdx).toContain('<Term id="tlb" first also="TLB" />');
    expect(fix7_content_zh_TW_mdx).toContain('也就是<Term id="aslr" first />');
  });
});

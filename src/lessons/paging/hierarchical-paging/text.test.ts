import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';

describe('hierarchical-paging lesson text', () => {
  it('Fix7: expand PD, PDPT and PML4 at their first use', () => {
    expect(fix7_content_en_mdx).toContain(
      'PD (page directory) or PDPT (page-directory-pointer table)',
    );
    expect(fix7_content_zh_TW_mdx).toContain(
      'PD（page directory）或 PDPT（page-directory-pointer table）',
    );
    expect(fix7_content_en_mdx).toContain('PML4 (page map level 4)');
    expect(fix7_content_zh_TW_mdx).toContain('PML4（page map level 4）');
  });

  it('Fix10: P4D has the kernel’s name; zh TLB is expanded once, with its acronym', () => {
    expect(fix7_content_en_mdx).toContain('P4D (page level 4 directory)');
    expect(fix7_content_zh_TW_mdx).toContain('P4D（page level 4 directory）');
    expect(fix7_content_en_mdx + fix7_content_zh_TW_mdx).not.toContain('4th-level');
    expect(fix7_content_zh_TW_mdx).toContain('<Term id="tlb" first also="TLB" />');
    expect(fix7_content_zh_TW_mdx).not.toContain('TLB（translation look-aside buffer');
  });

  it('Fix11 Gap: x86-64 canonical addresses and the hole between the halves', () => {
    expect(fix7_content_en_mdx).toContain(
      'requires every address to be **canonical**: bits 63–48 must all equal bit 47',
    );
    expect(fix7_content_zh_TW_mdx).toContain(
      '**正規位址**（canonical address）：第 63–48 位元必須全部等於第 47 位元',
    );
    for (const c of [fix7_content_en_mdx, fix7_content_zh_TW_mdx]) {
      expect(c).toContain('`0x00007fffffffffff`');
      expect(c).toContain('`0xffff800000000000`');
    }
  });

  it('LPA2 adds a fifth level only with 4 KB pages; 16 KB pages keep four', () => {
    expect(fix7_content_en_mdx).toContain(
      'which adds a fifth level with 4 KB pages; 16 KB pages still need only four',
    );
    expect(fix7_content_en_mdx).not.toContain('adds a fifth level for 52-bit addresses');
    expect(fix7_content_zh_TW_mdx).toContain('4 KB 粒度因此多出第五層，16 KB 粒度仍只需四層');
    expect(fix7_content_zh_TW_mdx).not.toContain('則為 52 位元位址加上第五層');
  });

  it('Fix13 L-hierarchical-paging-01, Fix14 R2-hierarchical-paging-01: any SS access (push/pop, stack- or frame-pointer operand) raises #SS', () => {
    expect(fix7_content_en_mdx).toContain(
      'or a stack fault (#SS) when the access uses the stack segment (stack operations such as push/pop, or an operand addressed through the stack or frame pointer)',
    );
    expect(fix7_content_zh_TW_mdx).toContain(
      '使用 stack segment 的存取（push／pop 等 stack 操作，或以 stack 指標、frame 指標為基底的運算元）則引發 stack fault（#SS）',
    );
  });
});

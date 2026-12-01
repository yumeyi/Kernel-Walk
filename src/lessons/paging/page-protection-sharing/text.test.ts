import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';

describe('page-protection-sharing lesson text', () => {
  it('Fix10: write-only pages are missing on x86-64 and RISC-V, not on every MMU (MIPS RI/XI)', () => {
    expect(conventionsEn).not.toContain('no real MMU');
    expect(conventionsZh).not.toContain('沒有任何真實的 MMU');
    expect(conventionsEn).toContain('x86-64 and RISC-V have no write-only encoding');
    expect(conventionsZh).toContain('x86-64 與 RISC-V 也沒有只可寫入的編碼');
    expect(conventionsEn).toContain(
      'MIPS with its RI (read inhibit) and XI (execute inhibit) bits',
    );
    // V3: ARM64 is not claimed to lack write-only (Permission Indirection unverified)
    expect(conventionsEn).not.toContain('ARM64');
  });

  it('Fix10: the process can tell the two SIGSEGV causes apart via si_code', () => {
    for (const s of [contentEn, contentZh]) {
      expect(s).toContain('`SEGV_MAPERR`');
      expect(s).toContain('`SEGV_ACCERR`');
    }
  });

  it('Fix10 X2 L-gap-02: the kernel is mapped into every address space, so no switch on a system call', () => {
    expect(contentEn).toContain(
      'the kernel can be mapped into the top of every address space, so a system call normally needs no page-table switch',
    );
    expect(contentZh).toContain('核心可以映射在每個位址空間的頂端');
  });

  it('Fix13 M-page-protection-sharing-01: a protection fault is a page fault flagged as a protection violation', () => {
    expect(contentEn).toContain(
      'raises a **protection fault** (on real CPUs, a page fault flagged as a protection violation)',
    );
    expect(contentZh).toContain('在真實 CPU 上是標記為保護違規的 page fault');
    expect(contentEn).toContain('On x86-64 both cases are the same page-fault exception (#PF)');
    expect(contentEn).toContain(
      'ARM64 takes the same abort exception and reports a translation fault or a permission fault in its fault status code',
    );
    expect(contentZh).toContain('兩種情況是同一個 page fault 例外（#PF）');
    expect(contentZh).toContain('ARM64 則是同一種 abort 例外');
  });
});

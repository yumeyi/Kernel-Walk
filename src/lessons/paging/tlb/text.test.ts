import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { parseRefs, simulate } from './engine';
import conv_en from './conventions.en.mdx?raw';
import conv_zh from './conventions.zh-TW.mdx?raw';

describe('tlb lesson text', () => {
  it('Fix5: name the effective memory-access time before EMAT', () => {
    expect(content_en).toContain('effective memory-access time');
  });

  it('Fix10: only a fully associative TLB compares every entry', () => {
    expect(content_en).not.toContain('compares all of them at once');
    expect(content_en).toContain('or the few ways of one set in a set-associative one');
    expect(content_zh).not.toContain('同時比較所有項目');
    expect(content_zh).toContain('集合關聯式只比較某一組（set）中的幾路');
  });

  it('Fix10: software-managed TLBs name SPARC V9, and shootdowns are explained (X2 S-gap-03)', () => {
    expect(content_en + content_zh).not.toMatch(/older SPARC|較舊 SPARC/);
    expect(content_en).toContain('MIPS or SPARC V9 (UltraSPARC)');
    expect(content_zh).toContain('MIPS 或 SPARC V9（UltraSPARC）');
    expect(content_en).toContain('inter-processor interrupt (IPI)');
    expect(content_zh).toContain('處理器間中斷（inter-processor interrupt，IPI）');
    for (const op of ['`munmap`', '`mprotect`']) {
      expect(content_en).toContain(op);
      expect(content_zh).toContain(op);
    }
  });

  it('Fix11 L: conventions state the fully associative TLB without global entries', () => {
    // Pages 0, 4, 8, 12 would share one set of a 4-set TLB; here all four stay resident.
    const t = simulate({
      entries: 4,
      policy: 'lru',
      mode: 'flush',
      tlbNs: 1,
      memNs: 100,
      refs: parseRefs('A0 4 8 12 0 4 8 12'),
    });
    expect(t.at(-1)!.state.history.slice(4)).toEqual(['hit', 'hit', 'hit', 'hit']);
    expect(conv_en).toContain('The TLB is fully associative');
    expect(conv_en).toContain('There are no *global* entries');
    expect(conv_zh).toContain('TLB 是完全關聯式');
    expect(conv_zh).toContain('這裡沒有標記為*全域*的核心映射項目');
  });
  it('Fix14 M-tlb-01: x86 shootdowns are not IPI-only (AMD INVLPGB since Linux 6.15)', () => {
    expect(content_en).not.toContain('Some architectures, such as ARM64');
    expect(content_en).toContain('`INVLPGB` on recent AMD server processors (Zen 3 and later)');
    expect(content_en).toContain('for processes active on four or more CPUs at once');
    expect(content_zh).toContain('`INVLPGB`；Linux 自 6.15 起用它處理核心映射');
    expect(content_zh).not.toContain('有些架構由硬體讓其他 CPU 核心的 TLB 失效');
  });

  it('Fix14 L-tlb-02: en says “up to” four extra reads, like zh', () => {
    expect(content_en).toContain('up to four extra reads with 4-level paging');
    expect(content_zh).toContain('最多額外讀四次');
  });

  it('Fix14 V3: the shootdown note points at this page, not at a lesson that never explains it', () => {
    expect(content_en + content_zh).not.toContain('multiprocessor-architecture');
    expect(content_en).toContain('explained under *On real systems* below');
    expect(content_zh).toContain('見下方「實際系統」一節');
    expect(content_zh).toContain('## 實際系統');
  });
});

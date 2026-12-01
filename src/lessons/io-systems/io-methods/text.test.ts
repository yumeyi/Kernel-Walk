import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import quiz from './quiz';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('io-methods lesson text', () => {
  it('Fix8: conventions give the tie order of both comparison winners', () => {
    expect(conventions_en).toContain(
      '*Fastest wall-clock completion* compares the total time first',
    );
    expect(conventions_zh).toContain('「總耗時最短」先比總耗時、再比 CPU 時間');
  });

  it('Fix10 L-io-methods-01: the pinning answer allows IOMMU addresses; the distractor is plainly wrong', () => {
    const q = quiz.find((x) => x.prompt.en.includes('pinned in physical memory'))!;
    if (q.kind !== 'choice') throw new Error('expected a choice question');
    const right = q.options[q.answer]!;
    expect(right.en).toContain('IOMMU-mapped');
    expect(right.en).not.toContain('directly');
    expect(right['zh-TW']).toContain('IOMMU 映射位址');
    const wrong = q.options.map((o) => o.en).join('\n');
    expect(wrong).not.toContain('page table');
    expect(q.explanation.en).toContain('IOMMU (I/O memory-management unit)');
  });

  it('Fix13 M-io-methods-01: an NVMe read takes tens of microseconds, like the other lessons say', () => {
    expect(content_en).not.toContain('only a few microseconds');
    expect(content_en).toContain('complete a read in tens of microseconds');
    expect(content_en).toContain('Optane in under 10 µs');
    expect(content_zh).not.toContain('延遲僅數微秒');
    expect(content_zh).toContain('完成一次讀取要數十微秒');
  });
});

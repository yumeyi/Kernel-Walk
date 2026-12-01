import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { parseRefs, simulate } from './engine';

const passes = (refs: string) =>
  simulate({ algorithm: 'esc', frames: 3, refs: parseRefs(refs) })
    .at(-1)!
    .marks!.filter((m) => m.startsWith('esc-')).length;

describe('page-replacement lesson text', () => {
  it('Fix8: conventions give the four enhanced-second-chance passes the engine runs', () => {
    // all referenced, one dirty: pass 2 clears the bits, pass 3 finds (0,0)
    expect(passes('1 2w 3 4')).toBe(3);
    // all referenced and dirty: pass 2 clears the bits, pass 4 finds (0,1)
    expect(passes('1w 2w 3w 4')).toBe(4);
    expect(conventions_en).toContain('sweeps at most four times');
    expect(conventions_en).toContain('pass 2 looks for (0,1) and clears the reference bit');
    expect(conventions_zh).toContain('最多掃描四圈');
  });
  it('Fix8: expand FIFO, OPT, LRU, LFU and MFU in the table', () => {
    expect(content_en).toContain('**FIFO** (first in, first out)');
    expect(content_en).toContain('**LRU** (least recently used)');
    expect(content_zh).toContain('**OPT**（optimal，最佳）');
    expect(content_zh).toContain('**LFU / MFU**（LFU：least frequently used');
  });
  it('Fix14 L-page-replacement-01: LFU/MFU counts restart at 1 when an evicted page returns', () => {
    // MFU, 2 frames: 1 1 2 3 evicts page 1 (count 2); 1 returns with count 1, so 4 evicts page 3
    // (the earlier-loaded of two count-1 pages). A lifetime count (3 for page 1) would evict page 1.
    const t = simulate({ algorithm: 'mfu', frames: 2, refs: parseRefs('1 1 2 3 1 4') });
    expect(t[4]!.state.evicted!.page).toBe(1);
    expect(t.at(-1)!.state.evicted!.page).toBe(3);
    expect(conventions_en).toContain('an evicted page starts again at 1 when it returns');
    expect(conventions_zh).toContain('被逐出後再載入，會從 1 重新計算');
    expect(content_en).toContain('fewest / most references since the page was loaded');
    expect(content_zh).toContain('這次載入以來參照次數最少／最多的 page');
  });
});

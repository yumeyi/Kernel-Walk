import { describe, expect, it } from 'vitest';
import contentZhFix6 from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import content_en from './content.en.mdx?raw';
import { LEVELS, WORKLOADS, simulate } from './engine';
import { strings } from './strings';

describe('storage-hierarchy lesson text', () => {
  it('Fix5: Q1 gives the miss time as a total and shows the AMAT form', () => {
    expect(quiz).toContain('99 ns more than a hit');
    expect(quiz).not.toContain('a miss goes to memory at 100 ns');
  });

  it('Fix6: “the whole stack” is the storage hierarchy, not a stack data structure', () => {
    expect(contentZhFix6).toContain('讓整個儲存階層看起來');
    expect(contentZhFix6).not.toContain('stack（堆疊）');
  });

  it('Fix7: conventions state write-allocate and that an L1 write-back refreshes the L2 line', () => {
    expect(conventions_en).toContain('write-allocate');
    expect(conventions_en).toContain('A write-back from L1 is a use of that L2 line');
    expect(conventions_zh).toContain('L1 寫回 L2 也算是使用了該 L2 cache line');
  });
  it('Fix8: write-backs add no time, as the conventions say', () => {
    let seen = 0;
    for (const id of WORKLOADS) {
      const t = simulate(id);
      t.forEach((step, i) => {
        if (!step.narration.key.startsWith('step.writeBack')) return;
        seen++;
        expect(step.state.time, `${id}:${i}`).toBe(t[i - 1]!.state.time);
      });
    }
    expect(seen).toBeGreaterThan(0);
    expect(conventions_en).toContain('Write-backs take no time');
    expect(conventions_zh).toContain('寫回不花時間');
  });
  it('Fix8: expand AMAT', () => {
    expect(content_en).toContain('average memory access time (AMAT)');
    expect(contentZhFix6).toContain('（average memory access time，AMAT）');
  });
  it('Fix10 L-storage-hierarchy-01/02: zh spells out SSD and states write-allocate like en', () => {
    expect(contentZhFix6).toContain('SSD（solid-state drive，固態硬碟）');
    expect(conventions_zh).toContain(
      'write-allocate（寫入未命中時，先像讀取一樣把區塊載入 L2 與 L1）',
    );
    expect(conventions_en).toContain(
      'write-allocate (a write miss first brings the block into L2 and L1',
    );
  });

  it('Fix13 L-storage-hierarchy-01: the scan has no reuse of a block, not no benefit from caching', () => {
    expect(content_en).toContain('what it lacks is reuse of a block');
    expect(contentZhFix6).toContain('它缺的是同一區塊的重複使用');
    expect(quiz).toContain('A scan that never returns to a block');
    expect(quiz).toContain('從不回頭使用同一區塊的掃描');
    expect(quiz).not.toContain('A scan with no reuse');
  });

  it('Fix13 D1: a same-data-center round trip is about 100 µs, between NVMe and a hard disk', () => {
    const ns = (id: string) => LEVELS.find((l) => l.id === id)!.ns;
    expect(ns('lan')).toBe(100_000);
    expect(ns('lan')).toBeGreaterThan(ns('nvme'));
    expect(ns('lan')).toBeLessThan(ns('hdd'));
  });

  it('Fix14 X3 doubt 1: the 8 ms level is a hard-disk access (seek + rotation), not a seek', () => {
    expect(content_en).not.toContain('a hard-disk seek about three months');
    expect(content_en).toContain('a hard-disk access (seek plus rotation) about three months');
    expect(contentZhFix6).toContain('一次硬碟存取，也就是 seek（尋軌）加上旋轉等待，大約要三個月');
    expect(strings.en['ladder.note']).toContain('a hard-disk access takes months');
    expect(strings['zh-TW']['ladder.note']).toContain('硬碟存取則要好幾個月');
  });

  it('Fix14 D9: conventions say that making room comes before placing the block in L2', () => {
    expect(conventions_en).toContain(
      'Making room comes first: L1 evicts (and writes back) its victim',
    );
    expect(conventions_zh).toContain('先騰出空間：L1 先逐出（並寫回）它的犧牲者');
  });
});

import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { LIMITS, simulate as rtSimulate } from './engine';
import { PRESETS as RT_PRESETS } from './presets';

describe('real-time-scheduling lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('取得 CPU 後會一直執行到阻塞（block）、主動讓出、');
    expect(content_zh).not.toContain('取得 CPU 後會一直執行到阻塞（blocking）、主動讓出、');
  });
  it('Fix9: conventions state the hyperperiod cap', () => {
    expect(conventions_en).toContain(`at most ${LIMITS.maxHorizon} ticks`);
    expect(conventions_zh).toContain(`最多 ${LIMITS.maxHorizon} 個 tick`);
  });

  it('Fix11 Gap: overload — RM misses only the low-priority task, EDF cascades', () => {
    const p = RT_PRESETS.find((x) => x.id === 'overloaded')!;
    const missed = (mode: 'rm' | 'edf') =>
      [
        ...new Set(
          rtSimulate({ ...p.input, mode })
            .at(-1)!
            .state.misses.map((m) => m.task),
        ),
      ].sort();
    expect(missed('rm')).toEqual([1]);
    expect(missed('edf')).toEqual([0, 1]);
    expect(content_en).toContain(
      'In the *Overloaded* preset only `T2` misses under RM, while under EDF both tasks do.',
    );
    expect(content_zh).toContain('在「過載」範例中，RM 只有 `T2` 錯過，EDF 則兩個任務都錯過。');
    expect(content_en).toContain('(the *domino effect*)');
    expect(content_zh).toContain('**骨牌效應**（domino effect）');
  });

  it('Fix13 L-real-time-scheduling-01: the overload note matches the drop-at-deadline engine', () => {
    const p = RT_PRESETS.find((x) => x.id === 'overloaded')!;
    const misses = rtSimulate({ ...p.input, mode: 'edf' })
      .at(-1)!
      .state.misses.map((m) => [m.task, m.time]);
    expect(misses).toEqual([
      [0, 16],
      [1, 20],
    ]);
    expect(conventions_en).toContain('that late instance is dropped');
    expect(content_en).toContain(
      'This simulator drops a job at its deadline, so a late job never keeps running here;',
    );
    expect(content_en).toContain('`T1` misses at 16 and `T2` at 20.)');
    expect(content_zh).toContain('本模擬器在截止時間到時就丟棄遲到的工作');
    expect(content_zh).toContain('`T1` 在 16 錯過，`T2` 在 20 錯過。）');
  });
});

import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { run } from './engine';

describe('system-evolution lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('。執行中的工作因 I/O 而阻塞（block）時，作業系統');
    expect(content_zh).not.toContain('。執行中的工作因 I/O 而阻塞（blocking）時，作業系統');
  });
  it('Fix8: jobs finishing I/O in the same tick queue in job-list order', () => {
    // A: CPU tick 0, I/O ticks 1–2; B: CPU tick 1, I/O tick 2. Both I/Os end at time 3.
    const jobs = [
      {
        name: 'A',
        bursts: [
          { kind: 'cpu', len: 1 },
          { kind: 'io', len: 2 },
          { kind: 'cpu', len: 1 },
        ],
      },
      {
        name: 'B',
        bursts: [
          { kind: 'cpu', len: 1 },
          { kind: 'io', len: 1 },
          { kind: 'cpu', len: 1 },
        ],
      },
    ] as const;
    for (const mode of ['multi', 'timeshare'] as const) {
      const end = run({
        mode,
        quantum: 2,
        jobs: jobs.map((j) => ({ ...j, bursts: [...j.bursts] })),
      }).at(-1)!;
      // A is first in the list, so it runs first
      expect(end.timeline[0]![3], mode).toBe('run');
      expect(end.timeline[1]![3], mode).toBe('ready');
    }
    expect(conventions_en).toContain('join the queue in the order of the job list');
    expect(conventions_zh).toContain('依工作列表的順序（A、B、C……）入隊');
  });
  it('Fix14 L-system-evolution-01: real-time systems meet deadlines, usually with fixed priorities', () => {
    expect(content_en).not.toContain('schedule by deadlines instead');
    expect(content_en).toContain('usually with fixed priorities (for example rate-monotonic)');
    expect(content_zh).not.toContain('則改以截止時間（deadline）排程');
    expect(content_zh).toContain('通常用固定優先權（例如速率單調排程）或最早截止時間優先排程');
  });
});

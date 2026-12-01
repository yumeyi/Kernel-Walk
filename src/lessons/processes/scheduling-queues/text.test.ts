import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { code } from './code';
import { LIMITS } from './engine';

describe('scheduling-queues lesson text', () => {
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });
  it('Fix10: zh spells out FCFS and SJF as en does', () => {
    expect(content_zh).toContain('FCFS（first-come, first-served，先到先服務）');
    expect(content_zh).not.toContain('（FCFS、SJF、RR……）');
  });

  it('Fix13 L-scheduling-queues-01: only normal tasks sit in a red-black tree', () => {
    expect(content_en).toContain('for normal tasks it is a red-black tree');
    expect(content_en).toContain(
      'real-time `SCHED_FIFO`/`SCHED_RR` tasks use one list per priority',
    );
    expect(content_zh).toContain('一般工作的部分是紅黑樹');
    expect(content_zh).toContain('`SCHED_FIFO`／`SCHED_RR` 即時工作則是每個優先權一條串列');
  });

  it('Fix13 S-scheduling-queues-02: the handlers refuse what the engine refuses', () => {
    const src = code.code;
    const body = (fn: string) => src.slice(src.indexOf(fn), src.indexOf('}', src.indexOf(fn)));
    for (const fn of ['void timer_interrupt', 'void start_io', 'void process_exit'])
      expect(body(fn)).toContain('if (!running) return;');
    expect(body('void io_complete')).toContain('if (dev->len == 0) return;');
    expect(body('void medium_term_swap_out')).toContain('if (ready.len == 0) return;');
  });

  it('Fix14 R1 doubt 2: only SCHED_FIFO/SCHED_RR use a list per priority (SCHED_DEADLINE is a tree)', () => {
    expect(content_en).not.toContain('while real-time tasks use one list per priority');
    expect(content_zh).not.toContain('；即時工作則是每個優先權一條串列');
  });
  it('Fix14 S-scheduling-queues-01: new_job says the job-pool cap is a demo limit', () => {
    const lines = code.code.split('\n');
    const i = lines.findIndex((l) => l.includes('void new_job('));
    expect(lines[i - 1]).toContain('The demo caps the job pool at 8 jobs');
    expect(LIMITS.maxJobs).toBe(8);
  });
});

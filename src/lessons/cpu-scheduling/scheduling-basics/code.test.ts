import { describe, expect, it } from 'vitest';
import { code } from './code';
import { decisionMarks, METRIC_INFO } from './model';

describe('scheduling-basics code panel', () => {
  it('a wake-up preemption puts the current task back in the ready queue (Fix5 A5)', () => {
    const wake = code.code.slice(
      code.code.indexOf('void on_io_complete'),
      code.code.indexOf('void on_exit'),
    );
    expect(wake).toContain('current->state = READY; enqueue(current);');
  });

  it('the timer tick preempts only in a preemptive kernel, like on_io_complete (Fix10 U04-2)', () => {
    const tick = code.code.slice(
      code.code.indexOf('void on_timer_tick'),
      code.code.indexOf('void on_io_complete'),
    );
    expect(tick).toContain('if (preemptive && --cur->quantum == 0)');
  });

  it('Fix16 L-U08-02: without preemption, transitions 2 and 3 do not light the schedule() branch', () => {
    const lines = code.code.split('\n');
    const lit = (marks: string[]) =>
      marks.flatMap((m) => code.marks[m] ?? []).map((n) => lines[n - 1]!);
    for (const id of ['timeout', 'wake'] as const) {
      const off = lit(decisionMarks(id, false)).join('\n');
      const on = lit(decisionMarks(id, true)).join('\n');
      expect(off, id).not.toContain('schedule();');
      expect(off, id).toContain('if (preemptive');
      expect(on, id).toContain('schedule();');
    }
    for (const id of ['block', 'exit'] as const)
      expect(lit(decisionMarks(id, false)).join('\n')).toContain('schedule();');
  });

  it('Fix16 L-U08-03: dispatch latency is 1 ms per dispatch; 2 ms is two dispatches', () => {
    expect(METRIC_INFO.dispatch.formula.en).toBe(
      'latency = 1 ms per dispatch; dispatched twice → 1 + 1 = 2 ms',
    );
    expect(METRIC_INFO.dispatch.formula['zh-TW']).toBe(
      '每次派送延遲 1 ms；派送兩次 → 1 + 1 = 2 ms',
    );
  });
});

import { describe, expect, it } from 'vitest';
import { code } from './code';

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
});

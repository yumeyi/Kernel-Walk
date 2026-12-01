import { describe, expect, it } from 'vitest';
import { code } from './code';

describe('process-states code panel', () => {
  it('swapping keeps the ready queue in step with the READY state (Fix5 A5)', () => {
    const out = code.code.slice(
      code.code.indexOf('bool swap_out'),
      code.code.indexOf('bool swap_in'),
    );
    const back = code.code.slice(code.code.indexOf('bool swap_in'));
    expect(out).toContain('dequeue_ready(p)');
    expect(back).toContain('enqueue_ready(p)');
  });
});

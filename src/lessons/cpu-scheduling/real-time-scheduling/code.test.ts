import { describe, expect, it } from 'vitest';
import { code } from './code';

describe('real-time-scheduling code panel', () => {
  it('a tie keeps the running task, as the conventions say (Fix5 A3)', () => {
    expect(code.code).toContain('t[i].period == best_period && i == running');
    expect(code.code).toContain('t[i].deadline == earliest && i == running');
    expect(code.code).toContain('pick_edf(t, n, *running) : pick_rm(t, n, *running)');
  });
});

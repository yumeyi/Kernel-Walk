import { describe, expect, it } from 'vitest';
import { codeFor } from './code';

describe('thrashing code panel', () => {
  it('PFF shrinks only after the warm-up window, like the engine (Fix5 A4)', () => {
    const c = codeFor('pff').code;
    expect(c).toContain('if (warm && rate < LOWER && has_idle_frame(p))');
  });
});

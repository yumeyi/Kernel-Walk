import { describe, expect, it } from 'vitest';
import { SPEEDS } from '@/components/usePlayer';
import { SYSTEM_STEP_MS, tokenSeconds } from './timing';

describe('message dot timing', () => {
  it('arrives before the next step at every player speed', () => {
    for (const s of SPEEDS) expect(tokenSeconds(s) * 1000).toBeLessThan(SYSTEM_STEP_MS / s);
    expect(tokenSeconds(1)).toBe(0.9);
  });
});

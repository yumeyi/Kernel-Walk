import { describe, expect, it } from 'vitest';
import { code } from './code';

describe('trap-and-emulate code panel', () => {
  it('binary translation turns pushf into a push of the virtual flags (Fix5 A13)', () => {
    expect(code.code).toContain('pushf -> push [vcpu.flags]');
  });
});

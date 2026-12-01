import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';

const item = (id: string) => ITEMS.find((i) => i.id === id)!;

describe('cryptography-basics explorer columns', () => {
  // Fix4 L-security-09: a benefit (forward secrecy) sat under Pitfall, a principle under
  // In practice and advice under Pitfall.
  it('Pitfall columns name a pitfall, not a benefit or a bare rule', () => {
    expect(item('hybrid').c.en).not.toContain('forward secrecy');
    expect(item('hybrid').b.en).toContain('forward secrecy');
    expect(item('os').c.en).toMatch(/^A predictable generator/);
    expect(item('os').b.en).toContain('getrandom()');
  });
  // Fix4 L-security-10: leaking patterns is ECB's problem; other encrypt-only modes lack integrity.
  it('only ECB is said to leak patterns', () => {
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(item('symmetric').c[loc]).toMatch(/CBC/);
      expect(item('symmetric').c[loc]).not.toMatch(
        /only encrypts \(such as ECB\)|只加密的模式（例如 ECB）/,
      );
    }
  });
});

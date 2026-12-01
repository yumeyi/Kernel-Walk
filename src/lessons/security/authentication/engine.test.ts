import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  ACCOUNTS,
  ATTACKS,
  DICTIONARY,
  SCHEMES,
  SLOW_ROUNDS,
  simulate,
  stored,
  toyHash,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (i: Input) => simulate(i).at(-1)!.state;
const names = (i: Input, status: string) =>
  run(i)
    .rows.filter((r) => r.status === status)
    .map((r) => r.name);

describe('password authentication', () => {
  it('plaintext: everything is exposed for free', () => {
    const s = run({ scheme: 'plain', attack: 'table', mfa: false });
    expect(s.cracked).toBe(5);
    expect(s.hashes).toBe(0);
  });

  it('unsalted hash + precomputed table: the table costs one pass over the dictionary and cracks every dictionary password', () => {
    const s = run({ scheme: 'hash', attack: 'table', mfa: false });
    expect(s.hashes).toBe(DICTIONARY.length);
    expect(names({ scheme: 'hash', attack: 'table', mfa: false }, 'cracked')).toEqual([
      'alice',
      'bob',
      'carol',
      'erin',
    ]);
    expect(names({ scheme: 'hash', attack: 'table', mfa: false }, 'safe')).toEqual(['dave']);
  });

  it('identical passwords give identical unsalted hashes, but different salted ones', () => {
    const [alice, bob] = ACCOUNTS;
    expect(stored('hash', alice!)).toBe(stored('hash', bob!));
    expect(stored('salted', alice!)).not.toBe(stored('salted', bob!));
  });

  it('salt makes the precomputed table useless', () => {
    expect(run({ scheme: 'salted', attack: 'table', mfa: false }).cracked).toBe(0);
    expect(run({ scheme: 'slow', attack: 'table', mfa: false }).cracked).toBe(0);
  });

  it('per-account guessing still cracks weak passwords; cost is the tries (2+2+4+8+3 = 19)', () => {
    const s = run({ scheme: 'salted', attack: 'guess', mfa: false });
    expect(s.cracked).toBe(4);
    expect(s.hashes).toBe(2 + 2 + 4 + 8 + 3);
  });

  it('unsalted guessing hashes the dictionary once for all accounts; salting forces a pass per account', () => {
    const plain = run({ scheme: 'hash', attack: 'guess', mfa: false });
    const salted = run({ scheme: 'salted', attack: 'guess', mfa: false });
    expect(plain.hashes).toBe(DICTIONARY.length);
    expect(plain.hashes).toBeLessThan(salted.hashes);
  });

  it('a slow hash multiplies the attacker’s cost by the work factor and finds the same passwords', () => {
    const fast = run({ scheme: 'salted', attack: 'guess', mfa: false });
    const slow = run({ scheme: 'slow', attack: 'guess', mfa: false });
    expect(slow.hashes).toBe(fast.hashes * SLOW_ROUNDS);
    expect(slow.cracked).toBe(fast.cracked);
  });

  it('a second factor leaves the attacker with no accessible accounts, whatever was cracked', () => {
    for (const scheme of SCHEMES)
      for (const attack of ATTACKS) {
        const s = run({ scheme, attack, mfa: true });
        expect(s.accessible).toBe(0);
        expect(run({ scheme, attack, mfa: false }).accessible).toBe(s.cracked);
      }
  });

  it('the toy hash is deterministic and sensitive to the input and the round count', () => {
    expect(toyHash('abc')).toBe(toyHash('abc'));
    expect(toyHash('abc')).not.toBe(toyHash('abd'));
    expect(toyHash('abc', 2)).not.toBe(toyHash('abc', 1));
    expect(toyHash('')).toBe('811c9dc5');
  });

  it('tolerates invalid input and every preset emits valid keys and code marks', () => {
    expect(
      simulate({ scheme: 'nope', attack: 'nope', mfa: false } as unknown as Input).length,
    ).toBeGreaterThan(2);
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });

  // Fix4 L-security-08
  it('nothing cracked has its own login sentence, with and without MFA', () => {
    for (const mfa of [false, true]) {
      const end = simulate({ scheme: 'salted', attack: 'table', mfa }).at(-1)!;
      expect(end.state.rows.some((r) => r.status === 'cracked')).toBe(false);
      expect(end.narration.key).toBe(mfa ? 'step.loginMfaNone' : 'step.loginNone');
    }
    const some = simulate({ scheme: 'hash', attack: 'table', mfa: false }).at(-1)!;
    expect(some.narration.key).toBe('step.login');
  });
  it('the slow scheme’s table step mentions the repeated rounds', () => {
    const t = simulate({ scheme: 'slow', attack: 'table', mfa: false });
    const step = t.find((s) => s.narration.key.startsWith('step.tableSalt'))!;
    expect(step.narration.key).toBe('step.tableSaltSlow');
    expect(step.narration.params?.rounds).toBe(SLOW_ROUNDS.toLocaleString('en-US'));
    expect(
      simulate({ scheme: 'salted', attack: 'table', mfa: false }).map((s) => s.narration.key),
    ).toContain('step.tableSalt');
  });
});

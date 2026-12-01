import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LEVELS, SCENARIOS, WALK_REFS, simulate } from './engine';
import { strings } from './strings';

describe('hardware-assisted virtualization walkthrough', () => {
  it('a VM exit saves state into the VMCS and the entry reloads it', () => {
    const t = simulate('exit');
    const exit = t.find((s) => s.narration.key === 'step.exitCpuid')!.state;
    expect(exit).toMatchObject({ mode: 'root', guestState: 'saved', exitReason: 'cpuid' });
    const entry = t.find((s) => s.narration.key === 'step.resume')!.state;
    expect(entry).toMatchObject({ mode: 'nonroot', guestState: 'loaded', exitReason: null });
    expect(t.at(-1)!.state.verdict).toBe(true);
  });

  it('the guest runs in non-root mode whenever its state is loaded, and vice versa', () => {
    for (const sc of SCENARIOS)
      for (const s of simulate(sc))
        if (s.state.phase !== 'enter' || s.state.guestState === 'loaded')
          expect(s.state.mode === 'nonroot').toBe(s.state.guestState === 'loaded');
  });

  it('an EPT violation exits, the hypervisor maps the page, and the retry succeeds', () => {
    const t = simulate('ept');
    expect(t.find((s) => s.narration.key === 'step.touch')!.state.eptMapped).toBe(false);
    expect(t.find((s) => s.narration.key === 'step.eptViolation')!.state.exitReason).toBe(
      'ept-violation',
    );
    expect(t.at(-1)!.state.eptMapped).toBe(true);
  });

  it('a two-dimensional walk costs (n+1)^2 − 1 = 24 references for 4+4 levels', () => {
    expect(LEVELS).toBe(4);
    expect(WALK_REFS).toBe(24);
    const t = simulate('walk');
    expect(t.map((s) => s.state.refs)).toEqual([0, 5, 10, 15, 20, 24, 24]);
  });

  for (const sc of SCENARIOS) {
    it(`${sc}: every step emits valid strings keys and code marks`, () => {
      const keys = new Set(Object.keys(strings.en));
      for (const step of simulate(sc)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], m).toBeDefined();
      }
    });
  }
  it('the result step points at no guest line', () => {
    for (const sc of SCENARIOS) {
      const end = simulate(sc).at(-1)!;
      if (end.state.phase === 'result') expect(end.state.line, sc).toBeNull();
    }
  });
});

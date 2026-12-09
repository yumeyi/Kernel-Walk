import { describe, expect, it } from 'vitest';
import {
  ALGOS,
  LIMITS,
  PROGRAMS,
  simulate,
  varText,
  verify,
  type Algo,
  type ProcId,
} from './engine';
import { PRESETS } from './presets';
import { codeFor } from './code';
import { strings } from './strings';

const run = (algo: Algo, order: ProcId[]) =>
  simulate(
    order.map((proc) => ({ proc })),
    algo,
  );

describe('software mutual exclusion engine', () => {
  it('verifies the classic results', () => {
    const v = Object.fromEntries(ALGOS.map((a) => [a, verify(a)]));
    // strict alternation: safe, no deadlock, but violates progress
    expect(v.turn!.mutualExclusion).toBeNull();
    expect(v.turn!.deadlock).toBeNull();
    expect(v.turn!.progress).not.toBeNull();
    // flag first: safe but can deadlock
    expect(v['flag-first']!.mutualExclusion).toBeNull();
    expect(v['flag-first']!.deadlock).not.toBeNull();
    expect(v['flag-first']!.progress).not.toBeNull();
    expect(v.bakery!.ticketBound).toBe(4);
    expect(v.peterson!.ticketBound).toBeNull();
    // checking before announcing: both enter
    expect(v['check-first']!.mutualExclusion).not.toBeNull();
    // Peterson and Bakery satisfy all three
    for (const a of ['peterson', 'bakery'] as const) {
      expect(v[a]!.mutualExclusion, a).toBeNull();
      expect(v[a]!.deadlock, a).toBeNull();
      expect(v[a]!.progress, a).toBeNull();
      expect(v[a]!.truncated, a).toBe(false);
    }
    // Bakery without `choosing` breaks mutual exclusion
    expect(v['bakery-broken']!.mutualExclusion).not.toBeNull();
  });

  it('every counterexample really reproduces its problem', () => {
    for (const a of ALGOS) {
      const v = verify(a);
      if (v.mutualExclusion) {
        expect(run(a, v.mutualExclusion.actions).at(-1)!.state.violated, a).toBe(true);
      }
      if (v.deadlock) expect(run(a, v.deadlock.actions).at(-1)!.state.stuck, a).toBe(true);
      if (v.progress) {
        const end = run(a, v.progress.actions).at(-1)!;
        expect(['n.spin', 'n.spinIdle'], a).toContain(end.narration.key);
      }
    }
  });

  it('Peterson: P0 enters first, P1 waits until P0 leaves', () => {
    // P0: flag, turn, check(pass), enter -> P1: flag, turn=0, check(spin) ...
    const t = run('peterson', [0, 0, 0, 1, 1, 1]);
    const s = t.at(-1)!;
    expect(s.state.procs[0].pc).toBe(3); // P0 in critical section
    expect(s.state.violated).toBe(false);
    expect(s.narration.key).toBe('n.spin');
  });

  it('each process cycles back to the entry section and counts completed sections', () => {
    const order: ProcId[] = [0, 0, 0, 0, 0, 0]; // P0 alone: flag, turn, check, leave cs, exit, rem
    const s = run('peterson', order).at(-1)!.state;
    expect(s.entered[0]).toBe(1);
    expect(s.procs[0].pc).toBe(0);
  });

  it('respects LIMITS and never throws', () => {
    const huge = Array.from({ length: LIMITS.maxActions * 2 }, (_, i) => ({
      proc: (i % 3 === 0 ? 1 : 0) as ProcId,
    }));
    for (const a of ALGOS) expect(simulate(huge, a)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset replays with valid strings and marks, and reaches the documented outcome', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const trace = simulate(p.actions, p.algo);
      const code = codeFor(p.algo);
      for (const step of trace) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
      const end = trace.at(-1)!.state;
      if (p.expect === 'violation') expect(end.violated, p.id).toBe(true);
      if (p.expect === 'deadlock') expect(end.stuck, p.id).toBe(true);
      if (p.expect === 'clean') expect(end.violated || end.stuck, p.id).toBe(false);
      if (p.expect === 'starved') {
        expect(trace.at(-1)!.narration.key, p.id).toBe('n.spinIdle');
        expect(end.idleBlocked, p.id).toBe(0);
        expect(end.stuck, p.id).toBe(false);
      }
    }
  });

  it('every code listing marks every instruction', () => {
    for (const a of ALGOS) {
      const code = codeFor(a);
      PROGRAMS[a].forEach((_, i) => expect(code.marks[`i${i}`], `${a}:i${i}`).toBeDefined());
    }
  });

  // L-synchronization-02: the write that ends the entry section used to go unmentioned
  it('names the flag write that takes wait-then-flag into the critical section', () => {
    const trace = run('check-first', [0, 1, 0, 1]);
    expect(trace[3]!.narration).toEqual({
      key: 'n.setEnterCs',
      params: { n: 0, name: 'flag[0]', v: 'true' },
    });
    expect(trace[4]!.narration).toEqual({
      key: 'n.setViolation',
      params: { n: 1, name: 'flag[1]', v: 'true' },
    });
  });

  // Fix16 L-U09-V-01: `bool flag[2]` reads false/true in the narration and on the stage, as the code
  // writes it; `choosing` is declared `int` (Lamport's 0/1), so the Bakery listing agrees with itself.
  it('writes each variable as its declared type', () => {
    expect(varText('flag0', 1)).toBe('true');
    expect(varText('flag1', 0)).toBe('false');
    for (const k of ['turn', 'number0', 'choosing1']) expect(varText(k, 1)).toBe('1');
    const pf = run('peterson', [0, 0]);
    expect(pf[1]!.narration.params).toMatchObject({ name: 'flag[0]', v: 'true' });
    expect(pf[2]!.narration.params).toMatchObject({ name: 'turn', v: '1' });
    for (const a of ALGOS) {
      const src = codeFor(a).code;
      for (const m of src.matchAll(/^(bool|int)\s+(\w+)\[2\]/gm)) {
        const assigns = [...src.matchAll(new RegExp(`${m[2]}\\[\\w\\] = (\\w+);`, 'g'))].map(
          (x) => x[1],
        );
        for (const v of assigns)
          expect(v, `${a}: ${m[2]}`).toMatch(m[1] === 'bool' ? /^(true|false)$/ : /^\d+$/);
      }
    }
  });

  // S-synchronization-02: the progress counterexample used to end in plain spins, with no banner
  it('flags a wait caused by an idle process as a progress violation', () => {
    const v = verify('turn');
    const trace = run('turn', v.progress!.actions);
    const end = trace.at(-1)!;
    expect(end.narration.key).toBe('n.spinIdle');
    expect(end.state.idleBlocked).not.toBeNull();
    const p = end.state.idleBlocked!;
    expect(end.narration.params).toMatchObject({ n: p, m: p === 0 ? 1 : 0 });
    // a wait while the other process is still contending is not a progress violation
    const peterson = run('peterson', [0, 0, 0, 1, 1, 1]).at(-1)!;
    expect(peterson.narration.key).toBe('n.spin');
    expect(peterson.state.idleBlocked).toBeNull();
    // the banner goes away as soon as anything changes
    const after = run('turn', [...v.progress!.actions, p === 0 ? 1 : 0]).at(-1)!;
    expect(after.state.idleBlocked).toBeNull();
    // no state with an idle-blocked process is reachable in Peterson or Bakery
    for (const a of ['peterson', 'bakery'] as const) expect(verify(a).progress, a).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import {
  exploreProgram,
  initialProgState,
  progOpText,
  stepProgram,
  type ProgScenario,
} from './semProgram';

const mutexScn: ProgScenario = {
  sems: { m: 1 },
  vars: { n: 0 },
  names: ['A', 'B'],
  threads: [0, 1].map(() => [
    { kind: 'wait', sem: 'm' } as const,
    { kind: 'work', label: 'cs()', tag: 'cs' } as const,
    { kind: 'add', v: 'n', d: 1 } as const,
    { kind: 'signal', sem: 'm' } as const,
  ]),
  forbidden: (inside) => inside.filter((t) => t === 'cs').length > 1,
};

describe('semProgram', () => {
  it('a mutex scenario never violates the invariant and always completes', () => {
    const r = exploreProgram(mutexScn);
    expect(r.violation).toBe(false);
    expect(r.deadlock).toBe(false);
    expect(r.completes).toBe(true);
  });

  it('without the wait both threads can be inside at once', () => {
    const broken: ProgScenario = {
      ...mutexScn,
      threads: mutexScn.threads.map((t) => t.slice(1)),
    };
    expect(exploreProgram(broken).violation).toBe(true);
  });

  it('opposite lock order deadlocks and the counterexample replays', () => {
    const w = (sem: string) => ({ kind: 'wait', sem }) as const;
    const s = (sem: string) => ({ kind: 'signal', sem }) as const;
    const scn: ProgScenario = {
      sems: { a: 1, b: 1 },
      vars: {},
      names: ['A', 'B'],
      threads: [
        [w('a'), w('b'), s('b'), s('a')],
        [w('b'), w('a'), s('a'), s('b')],
      ],
    };
    const r = exploreProgram(scn);
    expect(r.deadlock).toBe(true);
    let st = initialProgState(scn);
    for (const t of r.deadlockPath!) st = stepProgram(scn, st, t).state;
    expect(st.deadlock).toBe(true);
  });

  it('conditional ops skip when the variable differs', () => {
    const scn: ProgScenario = {
      sems: { s: 0 },
      vars: { c: 5 },
      names: ['A'],
      threads: [
        [
          { kind: 'ifWait', v: 'c', eq: 1, sem: 's' },
          { kind: 'work', label: 'x', tag: 't' },
        ],
      ],
    };
    const t = stepProgram(scn, initialProgState(scn), 0);
    expect(t.narration.key).toBe('n.skip');
    expect(t.state.threads[0]!.pc).toBe(1);
  });

  it('prints operations as code', () => {
    expect(progOpText({ kind: 'ifSignal', v: 'rc', eq: 0, sem: 'rw' })).toBe(
      'if (rc == 0) signal(rw);',
    );
    expect(progOpText({ kind: 'add', v: 'rc', d: -1 })).toBe('rc -= 1;');
  });

  it('tracks which thread holds each semaphore', () => {
    let st = initialProgState(mutexScn);
    st = stepProgram(mutexScn, st, 0).state; // A waits (takes m)
    expect(st.holders.m).toEqual([0]);
    st = stepProgram(mutexScn, st, 1).state; // B blocks: not a holder
    expect(st.holders.m).toEqual([0]);
    for (let i = 0; i < 3; i++) st = stepProgram(mutexScn, st, 0).state; // A: cs, add, signal → wakes B
    expect(st.holders.m).toEqual([1]);
    st = stepProgram(mutexScn, st, 1).state; // B: cs
    st = stepProgram(mutexScn, st, 1).state; // B: add
    st = stepProgram(mutexScn, st, 1).state; // B: signal
    expect(st.holders.m).toEqual([]);
  });

  it('goto jumps; a target past the end finishes the thread', () => {
    const scn: ProgScenario = {
      sems: {},
      vars: {},
      names: ['A'],
      threads: [
        [
          { kind: 'goto', to: 3 },
          { kind: 'work', label: 'skipped', tag: 't' },
        ],
      ],
    };
    let st = initialProgState(scn);
    const r = stepProgram(scn, st, 0);
    expect(r.narration.key).toBe('n.goto');
    st = r.state;
    expect(stepProgram(scn, st, 0).narration.key).toBe('n.done');
  });

  it('tryWait takes a free semaphore and jumps to the fail label when it is taken', () => {
    const scn: ProgScenario = {
      sems: { m: 1 },
      vars: {},
      names: ['A', 'B'],
      threads: [
        [
          { kind: 'wait', sem: 'm' },
          { kind: 'work', label: 'x', tag: 't' },
        ],
        [
          { kind: 'tryWait', sem: 'm', fail: 2 },
          { kind: 'work', label: 'y', tag: 't' },
          { kind: 'work', label: 'gave up', tag: 'g' },
        ],
      ],
    };
    let st = initialProgState(scn);
    st = stepProgram(scn, st, 0).state; // A takes m
    const r = stepProgram(scn, st, 1);
    expect(r.narration.key).toBe('n.tryFail');
    expect(r.state.threads[1]!.pc).toBe(2);
    expect(r.state.threads[1]!.blocked).toBeNull();
    // and takes it when it is free
    const free = stepProgram(scn, initialProgState(scn), 1);
    expect(free.narration.key).toBe('n.waitPass');
    expect(free.state.threads[1]!.pc).toBe(1);
    expect(progOpText({ kind: 'tryWait', sem: 'm', fail: 2 })).toBe('if (!trylock(m)) goto @2;');
  });

  describe('spin locks and tickets', () => {
    const cs = { kind: 'work', label: 'cs', tag: 'cs' } as const;
    const forbidden = (inside: readonly (string | null)[]) =>
      inside.filter((x) => x === 'cs').length > 1;
    const tas: ProgScenario = {
      sems: {},
      vars: { lock: 0 },
      names: ['A', 'B'],
      threads: [0, 1].map(() => [
        { kind: 'lock', v: 'lock', style: 'tas' } as const,
        cs,
        { kind: 'store', v: 'lock', value: 0 } as const,
      ]),
      forbidden,
      rounds: 2,
    };

    it('test-and-set keeps mutual exclusion over every interleaving and all rounds complete', () => {
      const r = exploreProgram(tas);
      expect(r.violation).toBe(false);
      expect(r.deadlock).toBe(false);
      expect(r.completes).toBe(true);
    });

    it('a plain test-then-set is not atomic: both threads can enter', () => {
      const broken: ProgScenario = {
        ...tas,
        threads: [0, 1].map(() => [
          { kind: 'spinWhile', v: 'lock', eq: 1 } as const,
          { kind: 'store', v: 'lock', value: 1 } as const,
          cs,
          { kind: 'store', v: 'lock', value: 0 } as const,
        ]),
        rounds: 1,
      };
      expect(exploreProgram(broken).violation).toBe(true);
    });

    it('rounds repeat the program and a finished thread stays done', () => {
      let st = initialProgState(tas);
      // A runs alone: lock, cs, store → round 2: lock, cs, store
      for (let i = 0; i < 6; i++) st = stepProgram(tas, st, 0).state;
      expect(st.threads[0]).toMatchObject({ pc: 3, iter: 2 });
      expect(stepProgram(tas, st, 0).narration.key).toBe('n.done');
    });

    it('a spinning thread is marked and clears the flag when it gets in', () => {
      let st = initialProgState(tas);
      st = stepProgram(tas, st, 0).state; // A takes the lock
      st = stepProgram(tas, st, 1).state; // B spins
      expect(st.threads[1]!.spinning).toBe(true);
      expect(st.vars.lock).toBe(1);
      st = stepProgram(tas, st, 0).state; // A in cs → leaves
      st = stepProgram(tas, st, 0).state; // A releases
      st = stepProgram(tas, st, 1).state; // B acquires
      expect(st.threads[1]!.spinning).toBe(false);
    });

    it('ticket lock: tickets are handed out in order and the holder is served in that order', () => {
      const ticket: ProgScenario = {
        sems: {},
        vars: { next: 0, serving: 0 },
        names: ['A', 'B'],
        threads: [0, 1].map(() => [
          { kind: 'ticket', v: 'next', local: 'my' } as const,
          { kind: 'spinTurn', v: 'serving', local: 'my' } as const,
          cs,
          { kind: 'add', v: 'serving', d: 1 } as const,
        ]),
        forbidden,
      };
      let st = initialProgState(ticket);
      st = stepProgram(ticket, st, 1).state; // B takes ticket 0
      st = stepProgram(ticket, st, 0).state; // A takes ticket 1
      expect(st.threads[1]!.locals.my).toBe(0);
      expect(st.threads[0]!.locals.my).toBe(1);
      st = stepProgram(ticket, st, 0).state; // A must spin
      expect(st.threads[0]!.spinning).toBe(true);
      const r = exploreProgram(ticket);
      expect(r.violation).toBe(false);
      expect(r.completes).toBe(true);
    });
  });
});

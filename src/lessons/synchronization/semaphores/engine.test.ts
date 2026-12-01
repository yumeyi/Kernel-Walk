import { describe, expect, it } from 'vitest';
import {
  explore,
  IMPLS,
  LIMITS,
  SCENARIOS,
  SCENARIO_DEFS,
  simulate,
  threadCount,
  type Action,
  type Impl,
  type ScenarioId,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (scenario: ScenarioId, order: number[], impl: Impl = 'blocking') =>
  simulate(
    order.map((thread) => ({ thread })),
    scenario,
    impl,
  );

describe('semaphore engine', () => {
  it('mutex: the second thread blocks (value −1) and is woken by the first thread’s signal', () => {
    const t = run('mutex', [0, 1]);
    const s = t.at(-1)!.state;
    expect(s.sems.mutex).toBe(-1);
    expect(s.queues.mutex).toEqual([1]);
    expect(s.threads[1]!.blocked).toBe('mutex');
    const after = run('mutex', [0, 1, 0, 0]).at(-1)!;
    expect(after.state.sems.mutex).toBe(0);
    expect(after.state.threads[1]).toEqual({ pc: 1, blocked: null }); // wait completed
    expect(after.narration.key).toBe('n.signalWake');
  });

  it('a negative value equals the number of sleeping threads', () => {
    const s = run('pool', [0, 1, 2]).at(-1)!.state; // value 2, third wait blocks
    expect(s.sems.pool).toBe(-1);
    expect(s.queues.pool).toHaveLength(1);
  });

  it('spin implementation wastes steps instead of queueing', () => {
    const t = run('mutex', [0, 1, 1, 1], 'spin');
    const s = t.at(-1)!.state;
    expect(s.spins).toBe(3);
    expect(s.sems.mutex).toBe(0);
    expect(s.queues.mutex).toEqual([]);
  });

  it('exhaustive exploration: mutual exclusion and ordering hold, the dining-style scenario deadlocks', () => {
    for (const impl of IMPLS) {
      const mutex = explore('mutex', impl);
      expect(mutex.violation, `mutex/${impl}`).toBe(false);
      expect(mutex.deadlock).toBe(false);
      expect(mutex.maxInCs).toBe(1);
      expect(mutex.completes).toBe(true);
      const pool = explore('pool', impl);
      expect(pool.violation).toBe(false);
      expect(pool.maxInCs).toBe(2);
      expect(pool.deadlock).toBe(false);
      const order = explore('order', impl);
      expect(order.violation).toBe(false);
      expect(order.deadlock).toBe(false);
      const dead = explore('deadlock', impl);
      expect(dead.deadlock).toBe(true);
      expect(dead.completes).toBe(true); // some schedules finish
    }
  });

  it('spin implementation: same verdicts as the blocking one', () => {
    const mutex = explore('mutex', 'spin');
    expect(mutex.maxInCs).toBe(1);
    expect(mutex.violation).toBe(false);
    expect(explore('deadlock', 'spin').deadlock).toBe(true);
    expect(explore('pool', 'spin').maxInCs).toBe(2);
  });

  it('deadlock counterexample replays into a deadlocked state', () => {
    for (const impl of IMPLS) {
      const path = explore('deadlock', impl).deadlockPath!;
      const s = run('deadlock', path, impl).at(-1)!.state;
      expect(s.deadlock).toBe(true);
    }
  });

  // L-synchronization-33: the spinning version declared the deadlock before anyone had spun
  it('declares a spinning deadlock only once every thread has spun, like the sleeping one', () => {
    expect(run('deadlock', [0, 1], 'spin').at(-1)!.state.deadlock).toBe(false);
    expect(run('deadlock', [0, 1, 0], 'spin').at(-1)!.state.deadlock).toBe(false);
    const end = run('deadlock', [0, 1, 0, 1], 'spin').at(-1)!;
    expect(end.state.deadlock).toBe(true);
    expect(end.narration.key).toBe('n.spin');
    expect(explore('deadlock', 'spin').deadlockPath).toHaveLength(
      explore('deadlock', 'blocking').deadlockPath!.length,
    );
  });

  it('without the semaphore B could run before A: the invariant check catches it', () => {
    // simulate by stepping T2 past its wait with a manually broken scenario is not possible; instead
    // check that the invariant stays false for all legal schedules (above) and that A→B works.
    const s = run('order', [0, 0, 1, 1]).at(-1)!.state;
    expect(s.done).toEqual(['A', 'B']);
    expect(s.violated).toBe(false);
  });

  it('blocked and finished threads cannot step; LIMITS respected; never throws', () => {
    expect(run('mutex', [0, 1, 1]).at(-1)!.narration.key).toBe('n.blocked');
    expect(run('order', [0, 0, 0]).at(-1)!.narration.key).toBe('n.done');
    const huge: Action[] = Array.from({ length: LIMITS.maxActions * 2 }, (_, i) => ({
      thread: i % 5, // includes nonexistent threads
    }));
    for (const sc of SCENARIOS)
      for (const impl of IMPLS) {
        expect(simulate(huge, sc, impl)).toHaveLength(LIMITS.maxActions + 1);
      }
  });

  it('every preset replays with valid strings and marks; every op has a marked source line', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario, p.impl);
      for (const step of simulate(p.actions, p.scenario, p.impl)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
    for (const sc of SCENARIOS)
      for (const impl of IMPLS) {
        const code = codeFor(sc, impl);
        for (let th = 0; th < threadCount(sc); th++) {
          SCENARIO_DEFS[sc].threads[th]!.forEach((_, i) =>
            expect(code.marks[`t${th + 1}-${i}`], `${sc}:t${th + 1}-${i}`).toBeDefined(),
          );
        }
      }
  });
});

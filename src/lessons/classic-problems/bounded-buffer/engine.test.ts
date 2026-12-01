import { describe, expect, it } from 'vitest';
import {
  explore,
  LIMITS,
  PROGRAMS,
  SCENARIOS,
  simulate,
  type Action,
  type ScenarioId,
  type Who,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (scenario: ScenarioId, order: Who[], capacity = 3) =>
  simulate(
    order.map((who) => ({ who })),
    scenario,
    capacity,
  );
const rep = (who: Who, n: number): Who[] => Array.from({ length: n }, () => who);

describe('bounded-buffer engine', () => {
  it('producer fills the buffer, blocks on empty (−1), and is woken by the consumer', () => {
    const t = run('correct', [...rep(0, 20)]);
    const s = t.at(-1)!.state;
    expect(s.slots).toEqual([1, 2, 3]);
    expect(s.sems.values.empty).toBe(-1);
    expect(s.threads[0].blocked).toBe('empty');
    const after = run('correct', [...rep(0, 20), ...rep(1, 5)]).at(-1)!;
    expect(after.state.threads[0].blocked).toBeNull();
    expect(after.narration.key).toBe('n.signalWake');
    // S-classic-problems-11: the semaphore narration names the thread
    expect(after.narration.params).toMatchObject({ by: 'C', who: 'P', sem: 'empty' });
    expect(t.at(-1)!.narration).toMatchObject({ key: 'n.waitBlock', params: { who: 'P' } });
    expect(run('correct', [0, 0]).at(-1)!.narration).toMatchObject({
      key: 'n.waitPass',
      params: { who: 'P', sem: 'empty' },
    });
  });

  it('every item is consumed exactly once and in order when both threads finish', () => {
    // Alternate between the threads, preferring whichever can run, until both are done.
    const actions: Action[] = [];
    for (let i = 0; i < LIMITS.maxActions; i++) {
      const cur = simulate(actions, 'correct', 2).at(-1)!.state;
      const pick = ([i % 2, (i + 1) % 2] as Who[]).find(
        (w) => cur.threads[w].blocked === null && cur.threads[w].iter < LIMITS.rounds,
      );
      if (pick === undefined) break;
      actions.push({ who: pick });
    }
    const end = simulate(actions, 'correct', 2).at(-1)!.state;
    expect(end.consumed).toEqual(Array.from({ length: LIMITS.rounds }, (_, i) => i + 1));
    expect(end.lost).toBe(0);
    expect(end.underflow).toBe(false);
  });

  it('exhaustive exploration: correct is safe; swapped waits deadlock; missing empty overflows', () => {
    for (const cap of [1, 2, 3, 5, 6]) {
      const ok = explore('correct', cap);
      expect(ok.deadlock, `correct/${cap}`).toBe(false);
      expect(ok.overflow).toBe(false);
      expect(ok.underflow).toBe(false);
      expect(ok.completes).toBe(true);
      expect(ok.truncated).toBe(false);
      const dead = explore('deadlock', cap);
      expect(dead.deadlock, `deadlock/${cap}`).toBe(true);
      expect(dead.completes).toBe(true);
      const over = explore('overflow', cap);
      expect(over.overflow, `overflow/${cap}`).toBe(true);
    }
  });

  it('counterexample schedules replay', () => {
    const d = explore('deadlock', 3).deadlockPath!;
    expect(run('deadlock', d).at(-1)!.state.deadlock).toBe(true);
    const o = explore('overflow', 3).overflowPath!;
    expect(run('overflow', o).at(-1)!.state.lost).toBeGreaterThan(0);
  });

  it('presets reproduce their documented outcome', () => {
    for (const p of PRESETS) {
      const end = simulate(p.actions, p.scenario, p.capacity).at(-1)!.state;
      if (p.expect === 'deadlock') expect(end.deadlock, p.id).toBe(true);
      if (p.expect === 'overflow') expect(end.lost, p.id).toBeGreaterThan(0);
      if (p.expect === 'clean') expect(end.deadlock || end.lost > 0, p.id).toBe(false);
    }
  });

  it('never throws; respects LIMITS; clamps capacity', () => {
    const huge: Action[] = Array.from({ length: 500 }, (_, i) => ({
      who: (i % 3 === 0 ? 1 : 0) as Who,
    }));
    for (const sc of SCENARIOS) {
      expect(simulate(huge, sc, 999)).toHaveLength(LIMITS.maxActions + 1);
      expect(simulate(huge, sc, NaN).at(-1)!.state.capacity).toBe(3);
      expect(simulate([], sc, 0).at(-1)!.state.capacity).toBe(LIMITS.minCapacity);
    }
  });

  it('valid strings and marks everywhere', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario);
      for (const step of simulate(p.actions, p.scenario, p.capacity)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
    for (const sc of SCENARIOS) {
      const code = codeFor(sc);
      PROGRAMS[sc][0].forEach((_, i) => expect(code.marks[`p${i}`], `${sc}:p${i}`).toBeDefined());
      PROGRAMS[sc][1].forEach((_, i) => expect(code.marks[`c${i}`], `${sc}:c${i}`).toBeDefined());
    }
  });
  it('lists an item as consumed at consume(item), not when it leaves its slot (M-classic-problems-02)', () => {
    const t = run('correct', [...rep(0, 20), ...rep(1, 10)]);
    for (let i = 1; i < t.length; i++) {
      const { key } = t[i]!.narration;
      const before = t[i - 1]!.state.consumed.length;
      const after = t[i]!.state.consumed.length;
      expect(after - before).toBe(key === 'n.consume' ? 1 : 0);
    }
    expect(t.some((s) => s.narration.key === 'n.remove')).toBe(true);
  });
});

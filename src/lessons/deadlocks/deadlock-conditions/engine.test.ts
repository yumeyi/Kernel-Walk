import { describe, expect, it } from 'vitest';
import { cardText, conditions, explore, LIMITS, SCENARIOS, scenario, simulate } from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (id: 'opposite' | 'ordered' | 'trylock', order: number[]) =>
  simulate(
    order.map((thread) => ({ thread })),
    id,
  );

describe('deadlock-conditions engine', () => {
  it('only opposite lock order can deadlock; ordering and trylock cannot', () => {
    expect(explore('opposite').deadlock).toBe(true);
    for (const id of ['ordered', 'trylock'] as const) {
      const r = explore(id);
      expect(r.deadlock, id).toBe(false);
      expect(r.completes, id).toBe(true);
      expect(r.truncated, id).toBe(false);
    }
  });

  it('in the deadlocked state all four conditions hold', () => {
    const s = run('opposite', [0, 1, 0, 1]).at(-1)!.state;
    expect(s.deadlock).toBe(true);
    const c = conditions(s);
    expect(c.mutualExclusion).toBe(true);
    expect(c.holdAndWait).toBe(true);
    expect(c.noPreemption).toBe(true);
    expect(c.circularWait).toBe(true);
    expect(c.waitFor).toEqual([[1], [0]]);
  });

  it('a blocked thread without a cycle: hold and wait holds but circular wait does not', () => {
    const s = run('ordered', [0, 1]).at(-1)!.state; // T1 holds a, T2 waits for a, holds nothing
    const c = conditions(s);
    expect(s.deadlock).toBe(false);
    expect(c.circularWait).toBe(false);
    expect(c.holdAndWait).toBe(false); // T2 holds nothing while it waits
    const s2 = run('opposite', [0, 1, 0]).at(-1)!.state; // T1 holds a and waits for b (held by T2)
    expect(conditions(s2).holdAndWait).toBe(true);
    expect(conditions(s2).circularWait).toBe(false); // T2 is not blocked yet
  });

  it('trylock: the thread gives up its first lock instead of waiting (hold and wait is gone)', () => {
    const s = run('trylock', [0, 1, 0, 1]).at(-1)!.state; // both try the second lock and fail
    expect(s.threads[0]!.pc).toBe(6);
    expect(s.threads[1]!.pc).toBe(6);
    expect(conditions(s).holdAndWait).toBe(false);
    expect(s.deadlock).toBe(false);
  });

  it('presets behave as documented', () => {
    for (const p of PRESETS) {
      const end = simulate(p.actions, p.scenario).at(-1)!.state;
      expect(end.deadlock, p.id).toBe(p.deadlock);
    }
  });

  it('never throws; respects LIMITS', () => {
    const wild = Array.from({ length: 300 }, (_, i) => ({ thread: i % 3 }));
    for (const id of SCENARIOS) expect(simulate(wild, id)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('valid strings; every operation has a marked source line', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario);
      for (const step of simulate(p.actions, p.scenario)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
    for (const id of SCENARIOS) {
      const code = codeFor(id);
      scenario(id).threads.forEach((ops, t) =>
        ops.forEach((_, i) =>
          expect(code.marks[`t${t + 1}-${i}`], `${id}:t${t + 1}-${i}`).toBeDefined(),
        ),
      );
    }
  });

  // M-deadlocks-02: the trylock card read `if (!trylock(b)) {` then use_both_resources(), with
  // wait()/signal() where the code says lock/unlock
  it('thread cards read literally, with lock/unlock like locks.c', () => {
    const card = (id: 'opposite' | 'trylock', th: number) => {
      const ops = scenario(id).threads[th]!;
      return ops.map((_, i) => cardText(ops, i));
    };
    expect(card('trylock', 0)).toEqual([
      'retry: lock(&a);',
      'if (!trylock(&b)) goto back_off;',
      'use_both_resources();',
      'unlock(&b);',
      'unlock(&a);',
      'return;',
      'back_off: unlock(&a);',
      'goto retry;',
    ]);
    expect(card('opposite', 1)).toEqual([
      'lock(&b);',
      'lock(&a);',
      'use_both_resources();',
      'unlock(&a);',
      'unlock(&b);',
    ]);
  });
});

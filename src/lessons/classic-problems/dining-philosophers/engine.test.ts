import { describe, expect, it } from 'vitest';
import { explore, holders, LIMITS, N, philState, SCENARIOS, scenario, simulate } from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';

describe('dining philosophers engine', () => {
  it('only the naive version can deadlock; no version lets neighbors eat together', () => {
    const r = Object.fromEntries(SCENARIOS.map((s) => [s, explore(s)]));
    expect(r.naive!.deadlock).toBe(true);
    for (const s of ['asymmetric', 'ordered', 'room'] as const) {
      expect(r[s]!.deadlock, s).toBe(false);
    }
    for (const s of SCENARIOS) {
      expect(r[s]!.violation, s).toBe(false);
      expect(r[s]!.completes, s).toBe(true);
      expect(r[s]!.truncated, s).toBe(false);
    }
  });

  it('the deadlock counterexample replays and every philosopher holds exactly the left chopstick', () => {
    const path = explore('naive').deadlockPath!;
    const end = simulate(
      path.map((thread) => ({ thread })),
      'naive',
    ).at(-1)!.state;
    expect(end.deadlock).toBe(true);
    expect(holders('naive', end)).toEqual([0, 1, 2, 3, 4]);
    for (let i = 0; i < N; i++) expect(philState('naive', end, i)).toBe('waiting');
  });

  it('chopstick ownership follows wait/signal', () => {
    // P0 takes c0 and c1, eats, then releases
    const run = (n: number) =>
      simulate(
        Array.from({ length: n }, () => ({ thread: 0 })),
        'naive',
      ).at(-1)!.state;
    expect(holders('naive', run(2))[0]).toBe(0);
    expect(holders('naive', run(2))[1]).toBe(0);
    expect(philState('naive', run(2), 0)).toBe('eating');
    expect(holders('naive', run(5)).every((h) => h === null)).toBe(true);
    expect(philState('naive', run(5), 0)).toBe('done');
    // room: after eating and putting both chopsticks down, only signal(room) is left
    const room = (n: number) =>
      simulate(
        Array.from({ length: n }, () => ({ thread: 0 })),
        'room',
      ).at(-1)!.state;
    expect(philState('room', room(1), 0)).toBe('hungry');
    expect(philState('room', room(6), 0)).toBe('leaving');
    expect(philState('room', room(7), 0)).toBe('done');
  });

  it('a chopstick released by one philosopher and taken by a neighbor shows the new holder', () => {
    // P1 takes c1, c2, eats, releases both; then P0 takes c0 and c1 (P0's right chopstick is c1)
    const actions = [1, 1, 1, 1, 1, 0, 0].map((thread) => ({ thread }));
    const s = simulate(actions, 'naive').at(-1)!.state;
    expect(s.sems.values.c1).toBe(0);
    expect(holders('naive', s)[1]).toBe(0);
    expect(holders('naive', s)[0]).toBe(0);
    expect(holders('naive', s)[2]).toBeNull();
  });

  it('ordered version: the last philosopher takes c0 before c4', () => {
    const ops = scenario('ordered').threads[N - 1]!;
    expect(ops[0]).toEqual({ kind: 'wait', sem: 'c0' });
    expect(ops[1]).toEqual({ kind: 'wait', sem: 'c4' });
  });

  it('presets behave as documented', () => {
    for (const p of PRESETS) {
      const end = simulate(p.actions, p.scenario).at(-1)!.state;
      expect(end.deadlock, p.id).toBe(p.deadlock);
      expect(end.violated, p.id).toBe(false);
    }
  });

  it('never throws, respects LIMITS', () => {
    const wild = Array.from({ length: 500 }, (_, i) => ({ thread: i % 9 }));
    for (const id of SCENARIOS) expect(simulate(wild, id)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('valid strings and every operation has a marked source line', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario);
      for (const step of simulate(p.actions, p.scenario)) {
        expect(keys.has(step.narration.key)).toBe(true);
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

  // L-classic-problems-10: the text called the tabs “Asymmetric” and “Ordering”
  it('the lesson text names the strategies as the tabs do', () => {
    for (const [lang, content, conventions] of [
      ['en', contentEn, conventionsEn],
      ['zh-TW', contentZh, conventionsZh],
    ] as const) {
      for (const id of ['asymmetric', 'ordered', 'room'] as const)
        expect(content, `${lang} ${id}`).toContain(`**${strings[lang][`scenario.${id}`]}**`);
      for (const id of ['asymmetric', 'ordered'] as const)
        expect(conventions, `${lang} ${id}`).toContain(strings[lang][`scenario.${id}`]);
    }
  });
  it('Fix6: the Try-this works: undo the first preset nine times, then P0 and P2 can finish first', () => {
    const kept = PRESETS[0]!.actions.slice(0, PRESETS[0]!.actions.length - 9);
    expect(kept).toEqual([{ thread: 0 }]);
    const actions = [...kept];
    for (const th of [0, 2])
      for (
        let k = 0;
        k < 20 && philState('naive', simulate(actions, 'naive').at(-1)!.state, th) !== 'done';
        k++
      )
        actions.push({ thread: th });
    const end = simulate(actions, 'naive').at(-1)!.state;
    expect(philState('naive', end, 0)).toBe('done');
    expect(philState('naive', end, 2)).toBe('done');
    expect(actions.every((a) => a.thread === 0 || a.thread === 2)).toBe(true);
  });
});

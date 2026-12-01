import { describe, expect, it } from 'vitest';
import {
  explore,
  LIMITS,
  READERS,
  SCENARIOS,
  scenario,
  scenarioOf,
  simulate,
  WRITER,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('readers-writers engine', () => {
  it('textbook facts hold over every interleaving', () => {
    const first = explore('first');
    const second = explore('second');
    const unsafe = explore('unsafe');
    for (const r of [first, second]) {
      expect(r.violation).toBe(false);
      expect(r.deadlock).toBe(false);
      expect(r.completes).toBe(true);
      expect(r.truncated).toBe(false);
    }
    // readers-preference: every reader that arrives after the writer started waiting overtakes it
    // (the first reader, which holds w, was already inside); writers-preference: fewer
    expect(first.maxCounters.overtakes).toBe(READERS - 1);
    // writer priority: once the writer waits, no reader gets past wait(r) ahead of it
    expect(second.maxCounters.overtakes ?? 0).toBe(0);
    // readers without a lock break the exclusion
    expect(unsafe.violation).toBe(true);
  });

  it('presets reproduce their documented behavior', () => {
    for (const p of PRESETS) {
      const end = simulate(p.actions, p.scenario).at(-1)!.state;
      if (p.overtakes !== undefined) {
        expect(end.counters.overtakes ?? 0, p.id).toBe(p.overtakes);
        expect(end.violated, p.id).toBe(false);
      }
      if (p.violation) expect(end.violated, p.id).toBe(true);
    }
    const first = simulate(PRESETS[0]!.actions, 'first').at(-1)!.state;
    expect(first.log).toContain('W:WRITE');
    expect(first.threads[WRITER]!.pc).toBe(3); // writer finished
    const second = simulate(PRESETS[1]!.actions, 'second').at(-1)!.state;
    expect(second.log).toContain('W:WRITE');
    expect(second.inside[1]).toBe('read'); // R2 finally reads, after the writer
  });

  it('counterexample for the unsafe version replays', () => {
    const path = explore('unsafe').violationPath!;
    const end = simulate(
      path.map((thread) => ({ thread })),
      'unsafe',
    ).at(-1)!.state;
    expect(end.violated).toBe(true);
  });

  it('never throws on arbitrary schedules and respects LIMITS', () => {
    const wild = Array.from({ length: 500 }, (_, i) => ({ thread: i % 7 }));
    for (const id of SCENARIOS) expect(simulate(wild, id)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('valid strings and every operation has a marked source line', () => {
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

  // L-classic-problems-06: a skipped `if` lit the wait(&w) / signal(&w) body that did not run
  it('a skipped two-line if lights only its test line', () => {
    for (const id of SCENARIOS) {
      const code = codeFor(id);
      const lines = code.code.split('\n');
      let skips = 0;
      for (const p of PRESETS.filter((x) => x.scenario === id))
        for (const step of simulate(p.actions, id)) {
          if (step.narration.key !== 'n.skip') continue;
          skips++;
          const lit = (step.marks ?? []).flatMap((m) => code.marks[m] ?? []);
          expect(lit.length, `${id} ${String(step.marks)}`).toBeGreaterThan(0);
          for (const n of lit) expect(lines[n - 1]!, id).toMatch(/\bif \(/);
        }
      if (id === 'first') expect(skips).toBeGreaterThan(0);
    }
  });

  // L-classic-problems-07: “R1 runs READ.” appeared on the step that leaves the reading section
  it('the work narration says the section is finished, not started', () => {
    expect(strings.en['n.work']).toMatch(/finishes/);
    expect(strings['zh-TW']['n.work']).toMatch(/完成/);
  });

  // S-classic-problems-12: the writer-priority version uses the semaphore names of the 1971 paper
  it('writer priority uses the paper’s semaphore names', () => {
    expect(Object.keys(scenarioOf('second').sems).sort()).toEqual([
      'mutex1',
      'mutex2',
      'mutex3',
      'r',
      'w',
    ]);
    expect(codeFor('second').code).toMatch(/wait\(&mutex3\)/);
  });
});

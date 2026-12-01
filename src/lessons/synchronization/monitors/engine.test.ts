import { describe, expect, it } from 'vitest';
import { explore, LIMITS, SCENARIOS, scenario, simulate } from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('monitors engine', () => {
  it('Mesa needs while; Hoare can use if', () => {
    const w = explore('mesa-while');
    expect(w.violation).toBe(false);
    expect(w.deadlock).toBe(false);
    expect(w.completes).toBe(true);
    expect(explore('mesa-if').violation).toBe(true);
    const h = explore('hoare-if');
    expect(h.violation).toBe(false);
    expect(h.deadlock).toBe(false);
    expect(h.completes).toBe(true);
    for (const id of SCENARIOS) expect(explore(id).truncated).toBe(false);
  });

  it('the stolen-wakeup schedule: C1 sleeps, P signals, C2 barges in, C1 resumes', () => {
    const run = (id: 'mesa-if' | 'mesa-while') =>
      simulate(PRESETS.find((p) => p.scenario === id)!.actions, id);
    const bug = run('mesa-if');
    expect(bug.at(-1)!.state.violated).toBe(true);
    expect(bug.at(-1)!.state.vars.count).toBe(-1);
    const fixed = run('mesa-while');
    expect(fixed.at(-1)!.state.violated).toBe(false);
    expect(fixed.at(-1)!.state.threads[1]!.status).toBe('cvSleep'); // C1 went back to sleep
  });

  it('Mesa signal keeps the monitor with the signaller; the woken thread must retry the mutex', () => {
    const t = simulate(
      [1, 1, 0, 0, 0, 0].map((thread) => ({ thread })),
      'mesa-while',
    );
    const s = t.at(-1)!.state;
    expect(t.at(-1)!.narration.key).toBe('n.signalWake');
    expect(s.owners.m).toBe(0); // P still holds it
    expect(s.threads[1]!.status).toBe('retry');
  });

  it('Hoare signal hands the monitor over and the signaller resumes after the woken thread leaves', () => {
    const t = simulate(
      [1, 1, 0, 0, 0, 0].map((thread) => ({ thread })),
      'hoare-if',
    );
    const s = t.at(-1)!.state;
    expect(t.at(-1)!.narration.key).toBe('n.signalHoare');
    expect(s.owners.m).toBe(1);
    expect(s.threads[0]!.status).toBe('urgent');
    // C1 takes the item, signals notFull (nobody), unlocks → P resumes as owner
    const traceAfter = simulate(
      [1, 1, 0, 0, 0, 0, 1, 1, 1].map((thread) => ({ thread })),
      'hoare-if',
    );
    const unlockStep = traceAfter.at(-1)!;
    expect(unlockStep.narration.key).toBe('n.urgent');
    expect(unlockStep.narration.params?.next).toBe('P');
    const after = unlockStep.state;
    expect(after.owners.m).toBe(0);
    expect(after.threads[0]!.status).toBe('run');
  });

  it('presets behave as documented; counterexample replays', () => {
    for (const p of PRESETS) {
      expect(simulate(p.actions, p.scenario).at(-1)!.state.violated, p.id).toBe(p.violation);
    }
    const path = explore('mesa-if').violationPath!;
    expect(
      simulate(
        path.map((thread) => ({ thread })),
        'mesa-if',
      ).at(-1)!.state.violated,
    ).toBe(true);
  });

  it('never throws on arbitrary schedules and respects LIMITS', () => {
    const wild = Array.from({ length: 500 }, (_, i) => ({ thread: i % 5 }));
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

  it('an unlock while a woken thread is retrying says it competes, not that nobody waits', () => {
    for (const id of SCENARIOS) {
      const p = PRESETS.find((x) => x.scenario === id)!;
      for (const step of simulate(p.actions, id)) {
        const k = step.narration.key;
        if (k !== 'n.unlock' && k !== 'n.unlockRetry') continue;
        const retrying = step.state.threads.some((t) => t.status === 'retry');
        expect(k).toBe(retrying ? 'n.unlockRetry' : 'n.unlock');
      }
    }
    const mesa = simulate(PRESETS.find((x) => x.scenario === 'mesa-if')!.actions, 'mesa-if');
    expect(mesa[7]!.narration).toEqual({
      key: 'n.unlockRetry',
      params: { who: 'P', m: 'm', next: ['C1'] },
    });
    expect(strings.en['n.unlockRetry']).toContain('already woken');
    expect(strings['zh-TW']['n.unlockRetry']).toContain('已被喚醒');
  });
});

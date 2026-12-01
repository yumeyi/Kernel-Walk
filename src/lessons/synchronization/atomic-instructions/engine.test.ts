import { describe, expect, it } from 'vitest';
import { progOpText } from '@/engine/semProgram';
import { explore, LIMITS, SCENARIOS, scenario, simulate } from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';

describe('atomic-instructions engine', () => {
  it('only the non-atomic test-then-set breaks mutual exclusion', () => {
    expect(explore('broken').violation).toBe(true);
    for (const id of ['tas', 'swap', 'cas', 'ticket'] as const) {
      const r = explore(id);
      expect(r.violation, id).toBe(false);
      expect(r.deadlock, id).toBe(false);
      expect(r.completes, id).toBe(true);
      expect(r.truncated, id).toBe(false);
    }
  });

  it('a ticket lock bounds how often others overtake a waiting thread; test-and-set does not', () => {
    const tas = explore('tas').maxCounters.overtakes ?? 0;
    const ticket = explore('ticket').maxCounters.overtakes ?? 0;
    expect(ticket).toBeLessThanOrEqual(2);
    expect(tas).toBeGreaterThan(ticket);
  });

  it('presets reproduce their story', () => {
    for (const p of PRESETS) {
      const end = simulate(p.actions, p.scenario).at(-1)!.state;
      expect(end.violated, p.id).toBe(p.violation);
    }
    const starve = simulate(PRESETS[2]!.actions, 'tas').at(-1)!.state;
    expect(starve.counters.overtakes).toBeGreaterThanOrEqual(3);
    const ticket = simulate(PRESETS[3]!.actions, 'ticket').at(-1)!.state;
    // T2 finished round 1 and took a new ticket (3), so T1 (ticket 1) enters first
    expect(ticket.inside[0]).toBe('cs');
    expect(ticket.threads[1]!.locals.my).toBe(3);
  });

  it('counterexample replays', () => {
    const path = explore('broken').violationPath!;
    expect(
      simulate(
        path.map((thread) => ({ thread })),
        'broken',
      ).at(-1)!.state.violated,
    ).toBe(true);
  });

  it('never throws and respects LIMITS', () => {
    const wild = Array.from({ length: 400 }, (_, i) => ({ thread: i % 5 }));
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

  // L-synchronization-06: the cards said `critical section`, `my = …` and `serving += 1;`
  it('lists every thread operation as the code panel writes it', () => {
    for (const id of SCENARIOS) {
      const code = codeFor(id);
      const lines = code.code.split('\n');
      scenario(id).threads[0]!.forEach((op, i) => {
        const line = lines[code.marks[`t1-${i}`]![0]! - 1]!.trim();
        expect(line.startsWith(progOpText(op)), `${id} op ${i}: ${line}`).toBe(true);
      });
    }
  });

  // L-synchronization-07: the conventions called it an “overtakes” counter, a name the page never shows
  it('the conventions name the counters as the page labels them', () => {
    for (const [lang, mdx] of [
      ['en', conventionsEn],
      ['zh-TW', conventionsZh],
    ] as const) {
      for (const k of ['stat.overtakes', 'verify.overtakes'] as const)
        expect(mdx).toContain(strings[lang][k].replace(/[:：] \{n\}$|[:：]\{n\}$/, ''));
      expect(mdx).not.toMatch(/overtakes”|「超越」/);
    }
  });
});

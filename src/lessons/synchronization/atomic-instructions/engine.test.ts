import { describe, expect, it } from 'vitest';
import { progOpText } from '@/engine/semProgram';
import { BOOL_LOCK, explore, LIMITS, SCENARIOS, scenario, simulate, varText } from './engine';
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

// Fix16 L-U09-03: the broken lock's `lock = 1` takes the thread into the critical section, and the
// second one breaks mutual exclusion; the narration says so instead of a bare assignment.
// Fix16 L-U09-04: test-and-set and swap declare `bool lock`, so the narration writes false/true.
describe('atomic-instructions narration follows the state', () => {
  const seq = (...threads: number[]) => threads.map((thread) => ({ thread }));
  it('broken: the two stores enter, then violate', () => {
    const tr = simulate(PRESETS.find((x) => x.id === 'broken')!.actions, 'broken');
    expect(tr.map((s) => s.narration.key)).toEqual([
      'n.init',
      'n.turnPass',
      'n.turnPass',
      'n.storeEnterCs',
      'n.storeViolation',
    ]);
    expect(tr[4]!.narration.params).toMatchObject({ who: 'T2', v: '1', other: ['T1'] });
    expect(tr[3]!.state.violated).toBe(false);
    expect(tr[4]!.state.violated).toBe(true);
  });
  it('a release stays a plain store', () => {
    const tr = simulate(seq(0, 0, 0), 'cas');
    expect(tr[3]!.narration).toMatchObject({ key: 'n.store', params: { v: '0' } });
  });
  it.each(['tas', 'swap'] as const)('%s writes the bool lock as false/true', (id) => {
    const tr = simulate(seq(0, 1, 0, 0), id);
    expect(tr.map((s) => s.narration.key)).toEqual([
      'n.init',
      'n.lockAcquireBool',
      'n.lockSpinBool',
      'n.work',
      'n.store',
    ]);
    expect(tr[4]!.narration.params).toMatchObject({ v: 'false' });
    expect(varText(id, 'lock', 1)).toBe('true');
    expect(varText(id, 'lock', 0)).toBe('false');
  });
  it('the int locks stay 0/1', () => {
    for (const id of ['broken', 'cas'] as const) {
      expect(BOOL_LOCK.has(id)).toBe(false);
      expect(varText(id, 'lock', 1)).toBe('1');
    }
    const tr = simulate(seq(0, 1), 'cas');
    expect(tr.map((s) => s.narration.key)).toEqual(['n.init', 'n.lockAcquire', 'n.lockSpin']);
  });
});

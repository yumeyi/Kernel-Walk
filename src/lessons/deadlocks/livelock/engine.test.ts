import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { LIMITS, MODES, metrics, normalizeSeed, simulate } from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('livelock engine', () => {
  it('fixed back-off: the threads fail in lock step forever (livelock), detected when the situation repeats', () => {
    const t = simulate('fixed', 0);
    const m = metrics(t);
    expect(m.livelock).toBe(true);
    expect(m.finished).toEqual([null, null]);
    expect(t.at(-1)!.state.repeating).toBe(true);
    // both threads fail every cycle
    expect(m.failures).toBe(2); // both fail once per cycle; the repeat is detected after one cycle
    // the history is the same four-tick cycle over and over
    const h = t.at(-1)!.state.history.map((p) => p.join('/'));
    expect(h.slice(0, 4)).toEqual(['start/start', 'try/try', 'release/release', 'backoff/backoff']);
  });

  it('asymmetric back-off breaks the symmetry; the first thread gets both locks', () => {
    const m = metrics(simulate('asymmetric', 0));
    expect(m.livelock).toBe(false);
    expect(m.finished[0]!).toBeLessThan(m.finished[1]!);
  });

  // L-deadlocks-10: the metric said tick 8 where narration and timeline said tick 7
  it('reports the finishing tick the narration names', () => {
    for (const mode of ['asymmetric', 'random'] as const) {
      const t = simulate(mode, 7);
      // a step's state.tick is the tick after the one its events happened in
      for (const s of t)
        for (const e of s.state.events)
          if (e.key === 'ev.done')
            expect(t.at(-1)!.state.finished[e.who === 'T1' ? 0 : 1], mode).toBe(s.state.tick - 1);
    }
    expect(metrics(simulate('asymmetric', 0)).finished).toEqual([7, 11]);
  });

  it('random back-off finishes for a range of seeds, and is deterministic for a given seed', () => {
    let finishedCount = 0;
    for (let seed = 0; seed < 50; seed++) {
      const m = metrics(simulate('random', seed));
      if (m.finished[0] !== null && m.finished[1] !== null) finishedCount++;
    }
    expect(finishedCount).toBeGreaterThanOrEqual(48);
    expect(JSON.stringify(simulate('random', 7))).toBe(JSON.stringify(simulate('random', 7)));
  });

  it('random mode that hits the tick limit is flagged as truncated, not as a proven livelock', () => {
    const cut = [7, 259, 816]
      .map((seed) => simulate('random', seed))
      .filter((t) => metrics(t).truncated);
    expect(cut.length).toBeGreaterThan(0);
    for (const t of cut) {
      const m = metrics(t);
      expect(m.livelock).toBe(false);
      expect(m.ticks).toBe(LIMITS.maxTicks);
      expect(m.finished.every((f) => f !== null)).toBe(false);
    }
  });

  it('locks are never owned by two threads and a finished thread holds nothing', () => {
    for (const mode of MODES) {
      for (const seed of [0, 1, 2, 3]) {
        const t = simulate(mode, seed);
        for (const s of t) {
          expect(s.state.owner.length).toBe(2);
          s.state.threads.forEach((th, i) => {
            if (th.phase === 'done') expect(s.state.owner.includes(i)).toBe(false);
            // holding flags agree with the owner table
            if (th.heldFirst) expect(s.state.owner[i]).toBe(i);
            if (th.heldSecond) expect(s.state.owner[1 - i]).toBe(i);
          });
        }
        expect(t.length).toBeLessThanOrEqual(LIMITS.maxTicks + 1);
      }
    }
  });

  it('normalizes the seed and never throws', () => {
    expect(normalizeSeed(NaN)).toBe(0);
    expect(normalizeSeed(1e9)).toBe(LIMITS.maxSeed);
    expect(normalizeSeed(-5)).toBe(0);
    expect(() => simulate('random', NaN)).not.toThrow();
  });

  it('presets behave as documented, with valid strings and marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const t = simulate(p.mode, p.seed);
      expect(metrics(t).livelock, p.id).toBe(p.livelock);
      for (const step of t) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(codeFor().marks[m], m).toBeDefined();
      }
    }
  });
  it('every per-thread event has a do.* string and its own code mark (two-event ticks)', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const mode of MODES)
      for (let seed = 0; seed <= 50; seed++)
        for (const step of simulate(mode, seed))
          for (const e of step.state.events) {
            expect(keys.has(`do.${e.key.slice(3)}`), e.key).toBe(true);
            if (e.key === 'ev.releaseRetry') expect(step.marks).toContain('giveway');
          }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    expect(
      unusedMarks(
        codeFor(),
        PRESETS.map((p) => simulate(p.mode, p.seed)),
      ),
    ).toEqual([]);
  });
});

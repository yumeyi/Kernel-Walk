import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  RECOVERY,
  abortedCount,
  detect,
  normalize,
  outcome,
  pickVictim,
  simulate,
  type DetInput,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const FREE = PRESETS[0]!.input; // first example, no deadlock
const DEAD = PRESETS[1]!.input; // P1 asks for one more A

/** Brute force: can every process run to completion in some order? */
function bruteFree(input: DetInput): boolean {
  const n = input.allocation.length;
  const rec = (done: boolean[], work: number[]): boolean => {
    if (done.every(Boolean)) return true;
    for (let i = 0; i < n; i++) {
      if (done[i]) continue;
      if (input.request[i]!.every((x, j) => x <= work[j]!)) {
        const d = [...done];
        d[i] = true;
        if (
          rec(
            d,
            work.map((w, j) => w + input.allocation[i]![j]!),
          )
        )
          return true;
      }
    }
    return false;
  };
  return rec(
    input.allocation.map((row) => row.every((x) => x === 0)),
    [...input.available],
  );
}

describe('deadlock detection engine', () => {
  it('first example: no deadlock (lowest-index-first finish order P3 P1 P0 P2 P4)', () => {
    const r = detect(FREE.allocation, FREE.request, FREE.available);
    expect(r.deadlocked).toEqual([]);
    expect(r.order).toEqual([3, 1, 0, 2, 4]);
    const t = simulate(FREE);
    expect(outcome(t)).toBe('free');
  });

  it('P1 asking for one more A: P0, P1, P2 and P4 are deadlocked', () => {
    expect(DEAD.request[1]).toEqual([2, 1, 0]);
    expect(DEAD.request.filter((_, i) => i !== 1)).toEqual(FREE.request.filter((_, i) => i !== 1));
    const r = detect(DEAD.allocation, DEAD.request, DEAD.available);
    expect(r.deadlocked).toEqual([0, 1, 2, 4]);
    expect(r.order).toEqual([3]); // P3 finishes and releases only (1, 1, 2)
    expect(DEAD.allocation[3]).toEqual([1, 1, 2]);
    const t = simulate(DEAD);
    expect(outcome(t)).toBe('deadlock');
    expect(t.at(-1)!.state.deadlocked).toEqual([0, 1, 2, 4]);
  });

  it('abort all: releases every deadlocked allocation and ends recovered', () => {
    const t = simulate(DEAD, 'abortAll');
    const last = t.at(-1)!.state;
    expect(outcome(t)).toBe('recovered');
    expect(last.aborted).toEqual([0, 1, 2, 4]);
    // P3 still holds (1,1,2); 4,6,6 in total, so the rest is free
    expect(last.available).toEqual([3, 5, 4]);
  });

  it('abort one at a time: the victim is the process holding the most units, and it needs fewer aborts', () => {
    expect(pickVictim(DEAD.allocation, [0, 1, 2, 4])).toBe(0); // P0 holds 4 units, the others 3, 3, 2
    const t = simulate(DEAD, 'abortOne');
    expect(outcome(t)).toBe('recovered');
    expect(t.at(-1)!.state.aborted).toEqual([0]);
    // quiz: P0's (1, 1, 2) plus P3's (1, 1, 2) gives Work (2, 2, 4), then P1, P2, P4 finish
    const after = DEAD.allocation.map((r, i) => (i === 0 ? [0, 0, 0] : r));
    const req = DEAD.request.map((r, i) => (i === 0 ? [0, 0, 0] : r));
    expect(detect(after, req, [1, 1, 2]).order).toEqual([3, 1, 2, 4]);
    expect(abortedCount(t)).toBeLessThan(abortedCount(simulate(DEAD, 'abortAll')));
  });

  it('abort one: keeps aborting while the deadlock remains', () => {
    // two independent two-process deadlocks on different resources
    const input: DetInput = {
      allocation: [
        [1, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1],
      ],
      request: [
        [0, 1, 0, 0],
        [1, 0, 0, 0],
        [0, 0, 0, 1],
        [0, 0, 1, 0],
      ],
      available: [0, 0, 0, 0],
    };
    const t = simulate(input, 'abortOne');
    expect(outcome(t)).toBe('recovered');
    expect(t.at(-1)!.state.aborted.length).toBe(2);
  });

  it('agrees with brute force on random states', () => {
    let seed = 987;
    const rnd = (k: number) => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed % k;
    };
    for (let trial = 0; trial < 400; trial++) {
      const n = 1 + rnd(5);
      const m = 1 + rnd(3);
      // simulate() first caps requests at what the system can ever supply; compare on that
      const input: DetInput = normalize({
        allocation: Array.from({ length: n }, () => Array.from({ length: m }, () => rnd(3))),
        request: Array.from({ length: n }, () => Array.from({ length: m }, () => rnd(3))),
        available: Array.from({ length: m }, () => rnd(3)),
      });
      const free = detect(input.allocation, input.request, input.available).deadlocked.length === 0;
      expect(free, JSON.stringify(input)).toBe(bruteFree(input));
      expect(outcome(simulate(input)) === 'free').toBe(free);
      // recovery always ends deadlock-free
      for (const rec of ['abortAll', 'abortOne'] as const) {
        const o = outcome(simulate(input, rec));
        expect(o === 'free' || o === 'recovered', `${rec} ${JSON.stringify(input)}`).toBe(true);
      }
    }
  });

  it('a state where nobody holds anything is deadlock free', () => {
    const t = simulate({ allocation: [[0, 0]], request: [[5, 5]], available: [0, 0] });
    expect(outcome(t)).toBe('free');
  });

  it('normalizes bad dimensions and survives the largest legal input in every mode', () => {
    const weird = {
      allocation: [[5, 5], [30]],
      request: [[1]],
      available: [-3, 99, 4, 4, 4],
    } as DetInput;
    expect(normalize(weird).available).toHaveLength(LIMITS.maxResources);
    const big: DetInput = {
      allocation: Array.from({ length: 6 }, () => [20, 20, 20, 20]),
      request: Array.from({ length: 6 }, () => [20, 20, 20, 20]),
      available: [0, 0, 0, 0],
    };
    for (const r of RECOVERY) {
      expect(() => simulate(big, r)).not.toThrow();
      expect(simulate(big, r).length).toBeLessThan(200);
    }
  });

  it('every preset emits valid string keys and code marks, and matches its deadlock flag', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const pr of PRESETS) {
      const t = simulate(pr.input, pr.recovery);
      expect(
        detect(pr.input.allocation, pr.input.request, pr.input.available).deadlocked.length > 0,
      ).toBe(pr.deadlock);
      for (const step of t) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${pr.id}:${m}`).toBeDefined();
      }
    }
  });
  it('aborting every deadlocked process keeps the completion order detection found', () => {
    const p = PRESETS.find((x) => x.id === 'abort-all')!;
    const t = simulate(p.input, 'abortAll');
    const before = t.at(-2)!.state;
    const after = t.at(-1)!.state;
    expect(after.verdict).toBe('recovered');
    expect(before.order.length).toBeGreaterThan(0);
    expect(after.order).toEqual(before.order);
  });
  it('counts of one process are in the singular', () => {
    for (const p of PRESETS)
      for (const r of RECOVERY)
        for (const st of simulate(p.input, r)) {
          const n = st.narration.params?.free ?? st.narration.params?.count;
          if (n === 1) expect(st.narration.key, `${p.id}/${r}`).toMatch(/One$/);
        }
    for (const v of Object.values(strings.en)) expect(v).not.toContain('(es)');
  });

  // L-deadlocks-07: Work showed Available at the start and after an abort, outside any run
  it('shows Work only inside a detection run', () => {
    for (const rec of RECOVERY)
      for (const pr of PRESETS)
        for (const s of simulate(pr.input, rec)) {
          const outside = ['start', 'rec.victim', 'rec.victimTie', 'rec.abortAll'].includes(
            s.narration.key,
          );
          expect(s.state.work === null, `${pr.id} ${rec} ${s.narration.key}`).toBe(outside);
        }
  });

  // L-deadlocks-08: a request beyond the system's total was called a deadlock, and an all-idle
  // state said “order –”
  it('caps impossible requests and words an all-idle state without an empty order', () => {
    const one = simulate({ allocation: [[1]], request: [[2]], available: [0] });
    expect(outcome(one)).toBe('free');
    expect(one[0]!.state.request).toEqual([[0]]);
    const idle = simulate({
      allocation: [
        [0, 0],
        [0, 0],
      ],
      request: [
        [1, 1],
        [2, 2],
      ],
      available: [0, 0],
    });
    expect(idle.at(-1)!.narration.key).toBe('end.freeNone');
    expect(strings.en['end.freeNone']).not.toContain('{seq}');
  });

  // L-deadlocks-09: the start vector had no parentheses; a victim marker used the whole narration
  it('writes the start vector in parentheses and labels a victim marker briefly', () => {
    expect(strings.en.start).toContain('({avail})');
    expect(strings['zh-TW'].start).toContain('({avail})');
    expect(strings.en['marker.victim']).toBe('Abort P{n}');
  });
});

// Fix16 L-U12-08: a tie on units was narrated as "holds the most (2)" with no word of the tie rule.
describe('deadlock-detection victim tie', () => {
  const tie: DetInput = {
    allocation: [
      [2, 0],
      [1, 1],
    ],
    request: [
      [0, 1],
      [1, 0],
    ],
    available: [0, 0],
  };
  it('names the tie and the lowest-number rule', () => {
    const s = simulate(tie, 'abortOne').find((x) => x.narration.key.startsWith('rec.victim'))!;
    expect(s.narration).toMatchObject({
      key: 'rec.victimTie',
      params: { n: 0, held: 2, tied: ['P1'] },
    });
    expect(strings.en['rec.victimTie']).toContain('the lowest number is chosen');
  });
  it('a clear victim keeps the plain sentence', () => {
    const p = PRESETS.find((x) => x.id === 'abort-one')!;
    const keys = simulate(p.input, 'abortOne').map((x) => x.narration.key);
    expect(keys).toContain('rec.victim');
    expect(keys).not.toContain('rec.victimTie');
  });
  it('the code panel states the tie rule too', () => {
    expect(code.code).toContain('/* tie: lowest number */');
  });
});

// Fix16 L-U12-11: a request is capped silently; the hint now says how.
it('the input hint states the request cap that normalize() applies', () => {
  const capped = normalize({ allocation: [[1]], request: [[25]], available: [3] });
  expect(capped.request[0]![0]).toBe(3);
  expect(strings.en['in.hint']).toContain('minus what the process already holds');
  expect(strings['zh-TW']['in.hint']).toContain('減去行程已持有的數量');
});

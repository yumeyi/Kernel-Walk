import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  needOf,
  normalize,
  outcome,
  safeSequence,
  simulate,
  type BankerInput,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

/** The first preset (project-chosen values). */
const EXAMPLE: BankerInput = {
  allocation: [
    [1, 0, 1],
    [2, 1, 0],
    [0, 2, 1],
    [3, 0, 2],
    [1, 1, 0],
  ],
  max: [
    [5, 3, 3],
    [3, 2, 2],
    [2, 4, 4],
    [6, 1, 4],
    [3, 3, 2],
  ],
  available: [2, 2, 3],
  request: null,
};

/** Does this order let every process finish? */
function orderIsSafe(input: BankerInput, order: number[]): boolean {
  const need = needOf(input);
  let work = [...input.available];
  for (const i of order) {
    if (!need[i]!.every((x, j) => x <= work[j]!)) return false;
    work = work.map((w, j) => w + input.allocation[i]![j]!);
  }
  return true;
}

const permutations = (n: number): number[][] => {
  if (n === 0) return [[]];
  const out: number[][] = [];
  const rec = (rest: number[], cur: number[]) => {
    if (rest.length === 0) out.push(cur);
    for (const x of rest)
      rec(
        rest.filter((r) => r !== x),
        [...cur, x],
      );
  };
  rec(
    Array.from({ length: n }, (_, i) => i),
    [],
  );
  return out;
};

/** Brute force: is there any order in which every process can run to completion? */
function bruteSafe(input: BankerInput): boolean {
  const need = needOf(input);
  return permutations(input.allocation.length).some((order) => {
    let work = [...input.available];
    for (const i of order) {
      if (!need[i]!.every((x, j) => x <= work[j]!)) return false;
      work = work.map((w, j) => w + input.allocation[i]![j]!);
    }
    return true;
  });
}

describe("banker's algorithm engine", () => {
  it('first example: need matrix and a safe sequence', () => {
    expect(PRESETS[0]!.input).toEqual(EXAMPLE);
    expect(needOf(EXAMPLE)).toEqual([
      [4, 3, 2],
      [1, 1, 2],
      [2, 2, 3],
      [3, 1, 2],
      [2, 2, 2],
    ]);
    // lowest-index-first picks P1, P0, P2, P3, P4; conventions.mdx also cites P1, P3, P4, P0, P2
    expect(safeSequence(EXAMPLE.allocation, needOf(EXAMPLE), EXAMPLE.available)).toEqual([
      1, 0, 2, 3, 4,
    ]);
    expect(orderIsSafe(EXAMPLE, [1, 3, 4, 0, 2])).toBe(true);
    const t = simulate(EXAMPLE);
    expect(outcome(t)).toBe('safe');
    expect(t.at(-1)!.state.order).toEqual([1, 0, 2, 3, 4]);
    expect(t.at(-1)!.state.work).toEqual([9, 6, 7]); // total resources (quiz: 9 instances of A)
  });

  it('request tests: grant, error, wait and unsafe denial', () => {
    const run = (process: number, amount: number[], over: Partial<BankerInput> = {}) =>
      simulate({ ...EXAMPLE, ...over, request: { process, amount } });
    const granted = run(2, [0, 2, 1]);
    expect(outcome(granted)).toBe('granted');
    expect(granted.at(-1)!.state.order).toEqual([2, 1, 0, 3, 4]);
    expect(outcome(run(1, [3, 0, 0]))).toBe('denied-exceeds'); // more than P1's remaining need
    expect(outcome(run(2, [0, 2, 1], { available: [0, 0, 0] }))).toBe('denied-unavailable');
    expect(outcome(run(3, [2, 0, 0]))).toBe('denied-unsafe');
    // quiz: after the pretend grant Available is (0, 2, 3) and every Need has A >= 1
    const pretendAlloc = EXAMPLE.allocation.map((r, i) =>
      i === 3 ? r.map((v, j) => v + [2, 0, 0][j]!) : r,
    );
    const pretend = { ...EXAMPLE, allocation: pretendAlloc, available: [0, 2, 3] };
    expect(needOf(pretend).every((r) => r[0]! >= 1)).toBe(true);
    expect(bruteSafe(pretend)).toBe(false);
    // the denial restores the original matrices
    const last = run(3, [2, 0, 0]).at(-1)!.state;
    expect(last.available).toEqual([2, 2, 3]);
    expect(last.allocation[3]).toEqual([3, 0, 2]);
    expect(last.work).toBeNull(); // the safety run's Work belongs to the pretend state
    expect(last.finish.every((f) => !f)).toBe(true);
  });

  it('an initial state with too few resources is unsafe', () => {
    const t = simulate({ ...EXAMPLE, available: [1, 1, 1] });
    expect(outcome(t)).toBe('unsafe');
    expect(t.at(-1)!.state.order).toEqual([]);
    expect(bruteSafe({ ...EXAMPLE, available: [1, 1, 1] })).toBe(false);
  });

  it('agrees with brute force on random states', () => {
    let seed = 12345;
    const rnd = (k: number) => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed % k;
    };
    for (let trial = 0; trial < 300; trial++) {
      const n = 1 + rnd(5);
      const m = 1 + rnd(3);
      const allocation = Array.from({ length: n }, () => Array.from({ length: m }, () => rnd(4)));
      const max = allocation.map((r) => r.map((a) => a + rnd(4)));
      const available = Array.from({ length: m }, () => rnd(5));
      const input: BankerInput = { allocation, max, available, request: null };
      const t = simulate(input);
      expect(outcome(t) === 'safe', JSON.stringify(input)).toBe(bruteSafe(input));
    }
  });

  it('normalizes bad dimensions and values without throwing', () => {
    const weird = {
      allocation: [[5, 5], [30]],
      max: [[1]],
      available: [-3, 99, 4, 4, 4, 4],
      request: { process: 9, amount: [1] },
    } as BankerInput;
    const n = normalize(weird);
    expect(n.available).toHaveLength(LIMITS.maxResources);
    expect(n.max[0]![0]).toBeGreaterThanOrEqual(n.allocation[0]![0]!);
    expect(n.request).toBeNull();
    expect(() => simulate(weird)).not.toThrow();
    const huge: BankerInput = {
      allocation: Array.from({ length: 50 }, () => [1, 1, 1, 1, 1, 1]),
      max: Array.from({ length: 50 }, () => [9, 9, 9, 9, 9, 9]),
      available: [0, 0, 0, 0, 0, 0],
      request: { process: 3, amount: [1, 1, 1, 1, 1, 1] },
    };
    expect(simulate(huge).length).toBeGreaterThan(0);
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const pr of PRESETS) {
      for (const step of simulate(pr.input)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${pr.id}:${m}`).toBeDefined();
      }
    }
  });

  // L-deadlocks-07: Work was shown (and outlined) before `work = available` and after a denial
  it('shows Work only from the safety run’s first step to its verdict', () => {
    for (const pr of PRESETS) {
      const t = simulate(pr.input);
      t.forEach((s, i) => {
        const inRun = t.slice(0, i + 1).some((x) => x.narration.key === 'safety.init');
        const restored =
          s.narration.key === 'end.deniedUnsafe' || s.narration.key === 'end.deniedUnsafeZero';
        expect(s.state.work === null, `${pr.id} #${i} ${s.narration.key}`).toBe(!inRun || restored);
      });
    }
  });
});

describe('bankers-algorithm strings (Fix6)', () => {
  it('the “no” prediction negates the vector order (≰), not “>” on every resource', () => {
    expect(strings.en['predict.no']).toBe('No (Need ≰ Work)');
    expect(strings['zh-TW']['predict.no']).toBe('不行（Need ≰ Work）');
  });
});

// Fix16 L-U12-05: the last scan step said "try the next process" / "Start again from P0" though the
// next step is the verdict (and P0 itself may have just finished).
describe('bankers last scan step', () => {
  const keys = (id: string) =>
    simulate(PRESETS.find((p) => p.id === id)!.input).map((s) => s.narration.key);
  it('safe: the last process to finish ends the scan', () => {
    const k = keys('safe');
    expect(k.at(-2)).toBe('scan.okLast');
    expect(k.filter((x) => x === 'scan.okLast')).toHaveLength(1);
  });
  it.each(['unsafe-request', 'unsafe-state'])(
    '%s: the last failed try says nobody can finish',
    (id) => {
      const k = keys(id);
      expect(k.at(-2)).toBe('scan.failLast');
      expect(k.filter((x) => x === 'scan.failLast')).toHaveLength(1);
    },
  );
  it('the sentences no longer name P0 or a next process', () => {
    expect(strings.en['scan.ok']).toContain('Start again from the first unfinished process.');
    expect(strings.en['scan.okLast']).not.toMatch(/Start again/);
    expect(strings.en['scan.failLast']).not.toMatch(/try the next/);
  });
});

// Fix16 S-U12-14: (4, 3, 2) vs (2, 2, 3) is not "more than" in every component.
it('compares the request with Available as vectors', () => {
  expect(strings.en['req.unavailable']).toContain('Request ({req}) ≰ Available ({avail})');
  expect(strings['zh-TW']['req.unavailable']).toContain('請求 ({req}) 不 ≤ Available ({avail})');
});

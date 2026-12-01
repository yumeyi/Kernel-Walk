import { describe, expect, it } from 'vitest';
import {
  CASES,
  CONDITIONS,
  CONDITION_IDS,
  applyOrder,
  findCycle,
  lockGraph,
  violations,
  type LockName,
} from './model';

describe('deadlock-prevention model', () => {
  it('classifies the cases: abba, ring and nested have a cycle; consistent does not', () => {
    const cyc = Object.fromEntries(
      CASES.map((c) => [c.id, findCycle(lockGraph(c.threads)) !== null]),
    );
    expect(cyc).toEqual({ abba: true, ring: true, consistent: false, nested: true });
  });

  it('finds a two-lock cycle for the classic case', () => {
    const c = findCycle(
      lockGraph([
        ['a', 'b'],
        ['b', 'a'],
      ]),
    );
    expect(c?.slice().sort()).toEqual(['a', 'b']);
  });

  it('reports the shortest cycle: the nested case deadlocks on a and d', () => {
    const nested = CASES.find((c) => c.id === 'nested')!;
    expect(findCycle(lockGraph(nested.threads))).toHaveLength(2);
  });

  it('a global order removes every cycle, for every case', () => {
    for (const c of CASES) {
      expect(findCycle(lockGraph(applyOrder(c.threads))), c.id).toBeNull();
    }
  });

  it('every cycle contains at least one edge against the order, and ordered graphs have none', () => {
    for (const c of CASES) {
      const edges = lockGraph(c.threads);
      if (findCycle(edges)) expect(violations(edges).length, c.id).toBeGreaterThan(0);
      expect(violations(lockGraph(applyOrder(c.threads)))).toEqual([]);
    }
  });

  it('holds for all two-thread permutations of up to three locks (exhaustive)', () => {
    const locks: LockName[] = ['a', 'b', 'c'];
    const seqs: LockName[][] = [];
    const gen = (cur: LockName[]) => {
      if (cur.length >= 2) seqs.push(cur);
      for (const l of locks) if (!cur.includes(l)) gen([...cur, l]);
    };
    gen([]);
    for (const x of seqs) {
      for (const y of seqs) {
        expect(findCycle(lockGraph(applyOrder([x, y])))).toBeNull();
      }
    }
  });

  it('exactly one condition is marked as the practical technique, and all text is bilingual', () => {
    expect(CONDITION_IDS.filter((i) => CONDITIONS[i].practical)).toEqual(['circular']);
    for (const i of CONDITION_IDS) {
      const c = CONDITIONS[i];
      for (const t of [c.name, c.technique, c.cost, c.used]) {
        expect(t.en.trim()).not.toBe('');
        expect(t['zh-TW'].trim()).not.toBe('');
      }
    }
    for (const c of CASES) {
      expect(c.title['zh-TW']).not.toBe('');
      expect(c.note['zh-TW']).not.toBe('');
    }
  });
});

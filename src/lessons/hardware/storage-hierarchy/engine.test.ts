import { describe, expect, it } from 'vitest';
import { translate } from '@/i18n/locales';
import { code } from './code';
import {
  COST,
  LEVELS,
  WORKLOADS,
  amat,
  humanTime,
  realTime,
  simulate,
  staleBlocks,
  workload,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (id: (typeof WORKLOADS)[number]) => simulate(id).at(-1)!.state;

describe('storage hierarchy', () => {
  it('human-time scale: 1 ns becomes 1 second', () => {
    expect(humanTime(1)).toEqual({ value: 1, unit: 'sec' });
    expect(humanTime(80)).toEqual({ value: 1.3, unit: 'min' });
    expect(humanTime(8_000_000).unit).toBe('month');
    expect(humanTime(150_000_000).unit).toBe('year');
    expect(realTime(80_000)).toEqual({ value: 80, unit: 'µs' });
    // each group (storage levels, then network round trips) is ordered by access time
    const groupOf = (l: (typeof LEVELS)[number]) => ('group' in l ? l.group : 'storage');
    expect(
      LEVELS.every(
        (l, i) => i === 0 || groupOf(l) !== groupOf(LEVELS[i - 1]!) || l.ns > LEVELS[i - 1]!.ns,
      ),
    ).toBe(true);
    expect(LEVELS.filter((l) => groupOf(l) === 'network').map((l) => l.id)).toEqual(['lan', 'wan']);
    // the network group comes after every storage level (Fix16 L-U01-06, D6 (a))
    expect(LEVELS.at(-3)!.id).toBe('hdd');
  });
  it('locality gives a much lower average access time than a scan of the same length', () => {
    const loc = last('locality');
    const scan = last('scan');
    expect(loc.accesses).toBe(10);
    expect(amat(loc)).toBeLessThan(amat(scan) / 2);
    expect(scan.hits.mem).toBe(10); // every block is new
    expect(loc.hits.l1 + loc.hits.l2 + loc.hits.mem).toBe(loc.accesses);
  });
  it('total time equals the sum of per-level costs', () => {
    for (const id of WORKLOADS) {
      const s = last(id);
      expect(s.time).toBe(s.hits.l1 * COST.l1 + s.hits.l2 * COST.l2 + s.hits.mem * COST.mem);
    }
  });
  it('passes the stale blocks as an array so zh-TW lists them with 、', () => {
    const stale = WORKLOADS.flatMap((id) => simulate(id)).filter(
      (s) => s.narration.key === 'step.stale',
    );
    expect(stale.length).toBeGreaterThan(0);
    for (const s of stale) expect(Array.isArray(s.narration.params?.blocks)).toBe(true);
    const many = stale.find((s) => (s.narration.params!.blocks as string[]).length > 1)!;
    expect(translate(strings['zh-TW'], 'step.stale', many.narration.params, '、')).toContain(
      'A、B',
    );
  });
  it('write-back leaves lower levels stale until the dirty block is evicted', () => {
    const t = simulate('writes');
    const afterWrite = t.find((s) => s.narration.key === 'write.l1')!.state;
    expect(staleBlocks(afterWrite)).toContain('A');
    expect(t.some((s) => s.narration.key === 'step.stale')).toBe(true);
    // eviction writes the dirty copies down: A into L2, and later B all the way to memory
    expect(t.some((s) => s.narration.key === 'step.writeBack')).toBe(true);
    const toMem = t.find((s) => s.narration.key === 'step.writeBackMem')!;
    expect(toMem.narration.params).toMatchObject({ block: 'B', ver: 1 });
    expect(t.at(-1)!.state.mem.B).toBe(1);
  });
  it('L2 is LRU too: an L2 hit moves that line to the MRU end of L2', () => {
    let checked = 0;
    for (const id of WORKLOADS) {
      const t = simulate(id);
      for (let i = 1; i < t.length; i++) {
        const prev = t[i - 1]!.state;
        const cur = t[i]!.state;
        if (cur.hits.l2 === prev.hits.l2 + 1) {
          expect(cur.l2.at(-1)?.block).toBe(cur.current);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
  it('caches never exceed their capacity', () => {
    for (const id of WORKLOADS)
      for (const s of simulate(id)) {
        expect(s.state.l1.length).toBeLessThanOrEqual(2);
        expect(s.state.l2.length).toBeLessThanOrEqual(4);
      }
    expect(workload('scan')).toHaveLength(10);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('the summary step marks no access as in progress and says “1 block” for one stale block', () => {
    for (const id of WORKLOADS) {
      const last = simulate(id).at(-1)!;
      expect(last.state.current, id).toBeNull();
      expect(last.state.at, id).toBe(workload(id).length);
    }
    expect(simulate('writes').at(-1)!.narration.key).toBe('step.doneOne');
    expect(strings.en['step.doneOne']).not.toContain('(s)');
    expect(strings.en['step.done']).not.toContain('(s)');
  });
});

describe('storage hierarchy code comments', () => {
  it('state the simulator costs in time units, not nanoseconds of the latency ladder', () => {
    expect(code.code).not.toMatch(/~?\d+ ns/);
    expect(code.code).toContain(`L1 hit: ${COST.l1} time unit`);
    expect(code.code).toContain(`L2 hit: ${COST.l2} units`);
    expect(code.code).toContain(`miss: ${COST.mem} units`);
  });

  it('Fix14 D9: an access only places its block at L2’s MRU end, after the write-backs made room', () => {
    let checked = 0;
    for (const id of WORKLOADS) {
      const t = simulate(id);
      for (let i = 1; i < t.length; i++) {
        const prev = t[i - 1]!.state;
        const cur = t[i]!.state;
        const l2Miss = cur.hits.l2 === prev.hits.l2 + 1 || cur.hits.mem === prev.hits.mem + 1;
        if (!l2Miss) continue;
        const before = prev.l2.map((x) => x.block).filter((b) => b !== cur.current);
        const after = cur.l2.map((x) => x.block);
        expect(after.at(-1), `${id} step ${i}`).toBe(cur.current);
        // the rest keeps its order; a clean LRU line may leave L2 without a write-back step
        expect([before, before.slice(1)], `${id} step ${i}`).toContainEqual(after.slice(0, -1));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(5);
  });
  it('Fix14 D9: the code panel makes room in L1 before filling L2 on a miss', () => {
    // engine: after an L1 write-back into L2, the miss places the new block after it (MRU end)
    const t = simulate('writes');
    const wb = t.findIndex((s) => s.narration.key === 'step.writeBack' && s.state.current === 'C');
    expect(t[wb + 1]!.state.l2.map((x) => x.block)).toEqual(['B', 'A', 'C']);
    const src = code.code;
    expect(src.indexOf('c = l1_fill(block, v);')).toBeGreaterThan(-1);
    expect(src.indexOf('c = l1_fill(block, v);')).toBeLessThan(src.indexOf('l2_fill(block, v);'));
  });
  it('Fix14 D9: the writes preset still ends with A stale in memory and B written back', () => {
    const t = simulate('writes');
    const last = t.at(-1)!;
    expect(last.narration.key).toBe('step.doneOne');
    expect(last.narration.params).toMatchObject({ amat: '70.6', stale: 1 });
    expect(staleBlocks(last.state)).toEqual(['A']);
    expect(last.state.mem).toEqual({ B: 1 });
    const toMem = t.findIndex((s) => s.narration.key === 'step.writeBackMem');
    expect(t[toMem + 1]!.state.current).toBe('F');
  });
});

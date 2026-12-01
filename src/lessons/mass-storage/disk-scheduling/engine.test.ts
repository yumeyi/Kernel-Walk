import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import {
  ALGORITHMS,
  compareAll,
  LIMITS,
  metrics,
  simulate,
  type Algorithm,
  type DiskInput,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

/** The first preset (project-chosen values). */
const MIXED: DiskInput = {
  algorithm: 'fcfs',
  cylinders: 200,
  head: 85,
  direction: 'down',
  requests: [130, 41, 176, 62, 104, 19, 151, 90],
};

const run = (algorithm: Algorithm, over: Partial<DiskInput> = {}) =>
  simulate({ ...MIXED, algorithm, ...over });
const order = (algorithm: Algorithm, over: Partial<DiskInput> = {}) =>
  run(algorithm, over).at(-1)!.state.served;

describe('disk-scheduling engine', () => {
  it('reproduces the hand-checked totals for 130,41,176,62,104,19,151,90 from 85', () => {
    expect(PRESETS[0]!.input).toEqual({ ...MIXED, algorithm: 'sstf' });
    expect(metrics(run('fcfs')).total).toBe(703); // 45+89+135+114+42+85+132+61
    expect(metrics(run('sstf')).total).toBe(248); // 5+14+26+21+25+114+21+22
    expect(order('sstf')).toEqual([90, 104, 130, 151, 176, 62, 41, 19]);
    expect(metrics(run('scan')).total).toBe(261); // 85→0 then →176
    expect(order('scan')).toEqual([62, 41, 19, 90, 104, 130, 151, 176]);
    expect(metrics(run('look')).total).toBe(223); // 85→19 then →176
    // content.mdx: SSTF is greedy, not optimal; LOOK (down first) beats it here
    expect(metrics(run('look')).total).toBeLessThan(metrics(run('sstf')).total);
    const cscan = metrics(run('cscan', { direction: 'up' }));
    expect(cscan.total).toBe(375); // 114 + 199 (return) + 62
    expect(cscan.sweep).toBe(176);
    const clook = metrics(run('clook', { direction: 'up' }));
    expect(clook.total).toBe(291); // 91 + 157 (return) + 43
    expect(clook.sweep).toBe(134);
  });

  it('serves every request exactly once and leaves nothing pending', () => {
    for (const alg of ALGORITHMS) {
      for (const direction of ['up', 'down'] as const) {
        const s = run(alg, { direction }).at(-1)!.state;
        expect([...s.served].sort((a, b) => a - b)).toEqual(
          [...MIXED.requests].sort((a, b) => a - b),
        );
        expect(s.pending).toEqual([]);
        expect(s.done).toBe(true);
      }
    }
  });

  it('SCAN-family algorithms work from both directions', () => {
    expect(order('look', { direction: 'up' })).toEqual([90, 104, 130, 151, 176, 62, 41, 19]);
    expect(metrics(run('look', { direction: 'up' })).total).toBe(91 + 157);
    expect(order('clook', { direction: 'down' })).toEqual([62, 41, 19, 176, 151, 130, 104, 90]);
  });

  it('handles empty queues, duplicates, requests at the head and the edges', () => {
    const empty = run('scan', { requests: [] });
    expect(empty).toHaveLength(1);
    expect(metrics(empty).total).toBe(0);
    expect(metrics(empty).average).toBe(0);
    const dup = run('sstf', { requests: [53, 53, 60, 60], head: 53 });
    expect(dup.at(-1)!.state.served).toEqual([53, 53, 60, 60]);
    expect(metrics(dup).total).toBe(7);
    // already on the edge: no zero-length edge move
    const edge = run('scan', { head: 0, direction: 'down', requests: [0, 10] });
    expect(edge.at(-1)!.state.served).toEqual([0, 10]);
    expect(metrics(edge).total).toBe(10);
  });

  it('SCAN pays for the trip to the edge, LOOK does not', () => {
    const input = { head: 90, direction: 'up' as const, requests: [95, 100, 105, 110, 115] };
    expect(metrics(run('scan', input)).total).toBe(199 - 90);
    expect(metrics(run('look', input)).total).toBe(25);
  });

  it('never throws on out-of-range input and clamps to LIMITS', () => {
    const wild = simulate({
      algorithm: 'cscan',
      cylinders: 99999,
      head: -5,
      direction: 'up',
      requests: Array.from({ length: 100 }, (_, i) => (i % 2 ? -50 : 99999)),
    });
    const last = wild.at(-1)!.state;
    expect(last.served).toHaveLength(LIMITS.maxRequests);
    expect(last.truncated).toBe(true);
    for (const s of wild) {
      expect(s.state.total).toBeGreaterThanOrEqual(0);
      expect(s.state.head).toBeGreaterThanOrEqual(0);
      expect(s.state.head).toBeLessThan(LIMITS.maxCylinders);
    }
    expect(() => simulate({ ...MIXED, cylinders: NaN, head: NaN })).not.toThrow();
  });

  it('compareAll covers every algorithm', () => {
    const all = compareAll(MIXED);
    expect(all.map((a) => a.algorithm)).toEqual([...ALGORITHMS]);
    expect(Object.fromEntries(all.map((a) => [a.algorithm, a.metrics.total]))).toMatchObject({
      // the Compare-tab values quoted in content.mdx (direction down)
      fcfs: 703,
      sstf: 248,
      scan: 261,
      look: 223,
    });
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.input.algorithm);
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key)).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    // Both directions, so every sweep (first pass, edge, jump, return pass) is reached.
    for (const a of ALGORITHMS)
      expect(unusedMarks(codeFor(a), [run(a), run(a, { direction: 'up' })]), a).toEqual([]);
    // The first sweep and the return sweep light different lines.
    const scan = run('scan').map((s) => s.marks?.[0]);
    expect(scan).toContain('ahead');
    expect(scan).toContain('back');
  });
});

describe('C-SCAN / C-LOOK code follows the sweep direction (Fix4 M-mass-storage-01)', () => {
  it.each(['cscan', 'clook'] as const)(
    '%s: no highlighted line assumes an upward sweep',
    (algorithm) => {
      const code = codeFor(algorithm);
      const lines = code.code.split('\n');
      for (const p of PRESETS) {
        for (const direction of ['up', 'down'] as const) {
          for (const step of simulate({ ...p.input, algorithm, direction })) {
            for (const m of step.marks ?? []) {
              for (const n of code.marks[m] ?? []) {
                expect(lines[n - 1]).not.toMatch(/ascending|up here|upward|lowest\(|LAST, 0/);
              }
            }
          }
        }
      }
    },
  );
});

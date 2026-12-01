import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  metrics,
  MODES,
  normalize,
  parseAccesses,
  simulate,
  tableEntries,
  type Machine,
  type Mode,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const machine = (id: string) => PRESETS.find((p) => p.id === id)!.machine;
const probes = (m: Machine, mode: Mode) =>
  simulate(m, mode)
    .at(-1)!
    .state.results.map((r) => r.probes);

describe('hashed-inverted-page-tables engine', () => {
  it('collisions preset: comparisons per organization', () => {
    const m = machine('collisions'); // accesses 1:12, 2:4, 2:9, 1:9
    expect(probes(m, 'hashed')).toEqual([3, 1, 1, 0]);
    expect(probes(m, 'inverted')).toEqual([4, 2, 5, 6]);
    expect(probes(m, 'inverted-hash')).toEqual([3, 1, 1, 1]);
  });

  it('the index of the matching entry is the frame, and misses fault in every mode', () => {
    const m = machine('collisions');
    for (const mode of MODES) {
      const r = simulate(m, mode).at(-1)!.state.results;
      expect(r.map((x) => x.frame)).toEqual([3, 1, 4, null]);
    }
  });

  it('one bucket degenerates into a scan over the used frames', () => {
    const m = machine('one-bucket'); // 1:1 is in frame 4
    expect(probes(m, 'inverted-hash')[0]).toBe(5);
    expect(probes(m, 'inverted')[0]).toBe(5);
    // hashed mode only chains the nodes of the process: P1 owns frames 0, 1, 4
    expect(probes(m, 'hashed')[0]).toBe(3);
  });

  it('inverted table size depends on frames only', () => {
    const m = machine('sparse');
    expect(tableEntries('inverted', m)).toBe(5);
    expect(tableEntries('hashed', { ...m, frames: [...m.frames, null] })).toBe(5);
  });

  it('computes metrics from the trace', () => {
    const t = simulate(machine('collisions'), 'hashed');
    expect(metrics(t)).toEqual({ accesses: 4, probes: 5, average: 1.25, worst: 3, faults: 1 });
  });

  it('normalizes, drops duplicates and never throws at the limits', () => {
    const n = normalize({
      buckets: 99,
      frames: [{ pid: 1, vpn: 5 }, { pid: 1, vpn: 5 }, ...Array.from({ length: 20 }, () => null)],
      accesses: Array.from({ length: 50 }, () => ({ pid: 9, vpn: 1e9 })),
    });
    expect(n.frames).toHaveLength(LIMITS.maxFrames);
    expect(n.frames[1]).toBeNull();
    expect(n.buckets).toBe(LIMITS.maxBuckets);
    expect(n.accesses).toHaveLength(LIMITS.maxAccesses);
    expect(n.accesses[0]).toEqual({ pid: LIMITS.maxPid, vpn: LIMITS.maxVpn });
    for (const mode of MODES) {
      expect(() => simulate(n, mode)).not.toThrow();
      expect(() => simulate(undefined as never, mode)).not.toThrow();
    }
  });

  it('parses references', () => {
    expect(parseAccesses('1:12, 2 0x1F, x, 3:4')).toEqual([
      { pid: 1, vpn: 12 },
      { pid: 2, vpn: 31 },
      { pid: 3, vpn: 4 },
    ]);
  });

  it('every preset in every mode emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const mode of MODES) {
        for (const step of simulate(p.machine, mode)) {
          expect(keys.has(step.narration.key), `${p.id}:${mode}:${step.narration.key}`).toBe(true);
          for (const mk of step.marks ?? [])
            expect(code[mode].marks[mk], `${p.id}:${mode}:${mk}`).toBeDefined();
        }
      }
    }
  });

  // L-paging-04: the last entry of a chain still said “next”, and zh said 都 after one comparison
  it('never says “next” right before the page fault', () => {
    let lastSeen = false;
    for (const p of PRESETS)
      for (const mode of MODES) {
        const t = simulate(p.machine, mode);
        t.forEach((step, i) => {
          if (t[i + 1]?.narration.key.startsWith('step.fault')) {
            expect(
              ['step.miss', 'step.free', 'step.miss.hashed'],
              `${p.id}:${mode}:${i}`,
            ).not.toContain(step.narration.key);
            lastSeen ||= step.narration.key.endsWith('Last');
          }
          if (step.narration.key === 'step.fault')
            expect(step.narration.params?.k, `${p.id}:${mode}`).toBeGreaterThan(1);
        });
      }
    expect(lastSeen).toBe(true);
  });

  it('Fix7: hashed mode narrates chain nodes (page→frame), not inverted-table entries with a pid', () => {
    for (const p of PRESETS) {
      const keys = simulate(p.machine, 'hashed').map((s) => s.narration.key);
      expect(
        keys.filter((k) => /^step\.(miss|missLast|hit|free|freeLast)$/.test(k)),
        p.id,
      ).toEqual([]);
      for (const mode of MODES.filter((m) => m !== 'hashed'))
        expect(
          simulate(p.machine, mode).some((s) => s.narration.key.endsWith('.hashed')),
          p.id,
        ).toBe(false);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { countFaults, MAX_STEPS, simulateArray } from './array';

const ACCESS = new Set(['hit', 'fault', 'evict']);

describe('vm-considerations: the conventions match the engine', () => {
  it('array traversal: at most 400 access steps, same-page runs collapse, totals count every access', () => {
    quoted('virtual-memory/vm-considerations/conventions.en.mdx', '400 steps');
    expect(MAX_STEPS).toBe(400);
    // column order with 64 B pages and one frame: every one of the 4096 accesses changes page
    const big = { rows: 64, cols: 64, pageBytes: 64, frames: 1, order: 'col' as const };
    const trace = simulateArray(big).map((s) => s.state);
    expect(trace.filter((s) => ACCESS.has(s.stage))).toHaveLength(400);
    const last = trace.at(-1)!;
    expect(last.truncated).toBe(true);
    expect(last.totals).toEqual({ faults: 4096, accesses: 4096 });
    expect(countFaults(big).faults).toBe(4096);
    // row order, 16 elements per page: one step per page, yet all 64 accesses are counted
    const row = simulateArray({ rows: 1, cols: 64, pageBytes: 64, frames: 4, order: 'row' });
    expect(row.filter((s) => ACCESS.has(s.state.stage))).toHaveLength(4);
    expect(row.at(-1)!.state.totals.accesses).toBe(64);
  });
});

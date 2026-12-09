import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  METHODS,
  allocate,
  minFramesFor,
  normalize,
  rowNote,
  type AllocInput,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const input = (over: Partial<AllocInput>): AllocInput => ({
  ...PRESETS.find((p) => p.id === 'two-sizes')!.input,
  ...over,
});

describe('allocate', () => {
  it('proportional preset: 50 frames over 8- and 115-page processes → 3 and 46', () => {
    const r = allocate(input({}));
    expect(r.rows.map((x) => x.raw)).toEqual([3, 46]);
    expect(r.rows.map((x) => x.frames)).toEqual([3, 46]);
    expect(r.pool).toBe(1);
  });

  it('equal preset: 74 frames over five large processes → 14 each, 4 left in the pool', () => {
    const r = allocate(PRESETS.find((p) => p.id === 'equal-five')!.input);
    expect(r.rows.map((x) => x.frames)).toEqual([14, 14, 14, 14, 14]);
    expect(r.pool).toBe(4);
  });

  it('equal allocation wastes frames on a tiny process (cap by page count)', () => {
    const r = allocate(
      input({
        method: 'equal',
      }),
    );
    expect(r.rows[0]!.frames).toBe(8);
    expect(r.rows[0]!.capped).toBe(17);
    expect(r.rows[1]!.frames).toBe(25);
    expect(r.pool).toBe(17);
  });

  it('priority: shares follow priority', () => {
    const r = allocate(
      input({
        method: 'priority',
        frames: 60,
        procs: [
          { pages: 100, priority: 1 },
          { pages: 100, priority: 2 },
        ],
      }),
    );
    expect(r.rows.map((x) => x.frames)).toEqual([20, 40]);
  });

  it('raises processes below the minimum by taking from the richest', () => {
    const r = allocate(
      input({
        frames: 20,
        minFrames: 4,
        procs: [
          { pages: 5, priority: 1 },
          { pages: 500, priority: 1 },
        ],
      }),
    );
    // raw proportional: 0 and 19 → first lifted to 4 (its page count is 5 ≥ 4), the donor pays 4
    expect(r.rows.map((x) => x.frames)).toEqual([4, 16]);
    expect(r.pool).toBe(0);
    expect(r.infeasible).toBe(false);
  });

  it('uses the free pool before taking frames from other processes', () => {
    const r = allocate(
      input({
        frames: 5,
        method: 'equal',
        minFrames: 2,
        procs: [
          { pages: 10, priority: 1 },
          { pages: 10, priority: 1 },
          { pages: 1, priority: 1 },
        ],
      }),
    );
    expect(r.rows.map((x) => x.frames)).toEqual([2, 2, 1]);
    expect(r.starved).toBe(0);
    expect(r.pool).toBe(0);
  });

  it('floors exactly (no floating-point off-by-one)', () => {
    const r = allocate(
      input({
        frames: 100,
        procs: [
          { pages: 57, priority: 1 },
          { pages: 43, priority: 1 },
        ],
      }),
    );
    expect(r.rows.map((x) => x.raw)).toEqual([57, 43]);
    expect(r.pool).toBe(0);
  });

  it('infeasible when the minima exceed the frames', () => {
    const procs = Array.from({ length: 5 }, () => ({ pages: 50, priority: 1 }));
    const r = allocate(input({ frames: 8, minFrames: 3, procs }));
    expect(r.infeasible).toBe(true);
    expect(r.rows.map((x) => x.frames)).toEqual([3, 3, 2, 0, 0]);
    expect(r.starved).toBe(3);
    expect(r.pool).toBe(0);
  });

  it('a process smaller than the minimum only needs its own pages', () => {
    const r = allocate(input({ minFrames: 6, procs: [{ pages: 2, priority: 1 }] }));
    expect(r.rows[0]!.need).toBe(2);
  });

  it('conserves frames and never goes negative across worst-case limits', () => {
    for (const method of METHODS) {
      for (const frames of [1, 7, 50, 10_000]) {
        for (const n of [1, 3, 8]) {
          const procs = Array.from({ length: n }, (_, i) => ({
            pages: 1 + i * 997,
            priority: 1 + (i % 10),
          }));
          const r = allocate({ frames, method, minFrames: 16, procs });
          const sum = r.rows.reduce((s, x) => s + x.frames, 0);
          expect(sum + r.pool).toBe(frames);
          expect(r.pool).toBeGreaterThanOrEqual(0);
          if (!r.infeasible) {
            expect(r.starved).toBe(0);
            r.rows.forEach((x) => expect(x.frames).toBeGreaterThanOrEqual(x.need));
          }
          for (const row of r.rows) {
            expect(row.frames).toBeGreaterThanOrEqual(0);
            expect(Number.isFinite(row.residentRatio)).toBe(true);
          }
        }
      }
    }
  });

  it('handles empty and garbage input without throwing', () => {
    expect(allocate(input({ procs: [] })).pool).toBe(50);
    const n = normalize(
      input({ frames: NaN, minFrames: -5, procs: [{ pages: Infinity, priority: 0 }] }),
    );
    expect(n.frames).toBe(LIMITS.frames[0]);
    expect(() => allocate(n)).not.toThrow();
  });

  it('every preset allocates consistently', () => {
    for (const p of PRESETS) {
      const r = allocate(p.input);
      expect(r.rows.reduce((s, x) => s + x.frames, 0) + r.pool).toBe(p.input.frames);
    }
  });
});

describe('minFramesFor', () => {
  it('simple load/store needs 2 frames', () => {
    expect(
      minFramesFor({
        instrStraddles: false,
        operands: 1,
        indirectLevels: 0,
        operandStraddles: false,
      }),
    ).toBe(2);
  });
  it('one-level indirect with straddling adds up', () => {
    // 2 + 2 operands × 2 refs × 2 pages = 10
    expect(
      minFramesFor({
        instrStraddles: true,
        operands: 2,
        indirectLevels: 1,
        operandStraddles: true,
      }),
    ).toBe(10);
  });

  // L-virtual-memory-08: the process whose frames were taken for a minimum had no note, and the
  // formula note gave the corrections in the wrong order
  it('records the frames a process hands to one below its minimum', () => {
    const r = allocate({
      method: 'proportional',
      frames: 10,
      minFrames: 5,
      procs: [
        { pages: 1000, priority: 1 },
        { pages: 1, priority: 1 },
        { pages: 2, priority: 1 },
      ],
    });
    expect(r.infeasible).toBe(false);
    expect(r.rows[0]!.raw).toBe(9);
    expect(r.rows[0]!.frames).toBe(7);
    expect(r.rows[0]!.donated).toBe(2);
    expect(r.rows.slice(1).every((row) => row.donated === 0)).toBe(true);
    const note = strings.en['formula.note'];
    expect(note.indexOf('capped')).toBeLessThan(note.indexOf('lifted'));
  });

  it('Fix16 L-U15-03: a process smaller than the minimum is raised to its pages, not to the minimum', () => {
    const input: AllocInput = {
      frames: 100,
      method: 'proportional',
      minFrames: 10,
      procs: [
        { pages: 3, priority: 1 },
        { pages: 500, priority: 1 },
      ],
    };
    const r = allocate(input);
    expect(r.rows[0]!.frames).toBe(3);
    expect(rowNote(r, 0, 10)).toEqual({ key: 'note.raisedPages', params: { n: 3, min: 10 } });
  });
});

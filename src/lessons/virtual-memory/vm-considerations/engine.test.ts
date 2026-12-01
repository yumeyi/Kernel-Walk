import { describe, expect, it } from 'vitest';
import { arrayCode, pinCode } from './code';
import {
  LIMITS,
  MAX_STEPS,
  countFaults,
  normalizeArray,
  simulateArray,
  type ArrayInput,
} from './array';
import { simulatePin } from './pin';
import { ARRAY_PRESETS, PIN_PRESETS } from './presets';
import { strings } from './strings';
import { PAGE_BYTES, formatBytes, coveragePercent, tlbReach } from './tlb';

const A = (o: Partial<ArrayInput>): ArrayInput => ({
  rows: 16,
  cols: 16,
  pageBytes: 64,
  frames: 2,
  order: 'row',
  ...o,
});

describe('array traversal', () => {
  it('row order faults once per page; column order faults on every access', () => {
    const row = countFaults(A({}));
    expect(row).toMatchObject({ faults: 16, accesses: 256, pages: 16 });
    // 16 pages cycle through 2 frames under LRU: every column visits all rows → a miss each time.
    expect(countFaults(A({ order: 'col' })).faults).toBe(256);
  });

  it('column order is fine when every page fits', () => {
    expect(countFaults(A({ pageBytes: 128, frames: 8, order: 'col' })).faults).toBe(8);
  });

  it('one row per page, 1 frame: rows × cols faults by column, rows by row (the 1024×1024 prose case scaled down)', () => {
    // 4-byte elements: a 64-element row is 256 bytes, so 64×64 with 256-byte pages is the same shape.
    const row = countFaults({ rows: 64, cols: 64, pageBytes: 256, frames: 1, order: 'row' });
    const col = countFaults({ rows: 64, cols: 64, pageBytes: 256, frames: 1, order: 'col' });
    expect(row.faults).toBe(64);
    expect(col.faults).toBe(64 * 64);
  });

  it('the trace agrees with countFaults and ends with the exact totals', () => {
    for (const p of ARRAY_PRESETS) {
      const t = simulateArray(p.input);
      expect(t.at(-1)!.state.faults).toBe(countFaults(p.input).faults);
    }
  });

  it('caps the animation but keeps the totals exact', () => {
    const inp = A({ rows: 64, cols: 64, pageBytes: 64, frames: 1, order: 'col' });
    const t = simulateArray(inp);
    expect(t.length).toBeLessThanOrEqual(MAX_STEPS + 3);
    expect(t.at(-1)!.state.faults).toBe(countFaults(inp).faults);
    expect(t.some((x) => x.state.truncated)).toBe(true);
  });

  it('tolerates garbage input', () => {
    const n = normalizeArray({
      rows: NaN,
      cols: 1e9,
      pageBytes: -5,
      frames: 0,
      order: 'x' as never,
    });
    expect(n.rows).toBe(LIMITS.rows[0]);
    expect(n.cols).toBe(LIMITS.cols[1]);
    expect(() => simulateArray(n)).not.toThrow();
  });
});

describe('array model checks', () => {
  const brute = (inp: ArrayInput) => {
    const n = normalizeArray(inp);
    const res: number[] = [];
    let faults = 0;
    for (let a = 0; a < n.rows * n.cols; a++) {
      const [i, j] =
        n.order === 'row'
          ? [Math.floor(a / n.cols), a % n.cols]
          : [a % n.rows, Math.floor(a / n.rows)];
      const p = Math.floor(((i * n.cols + j) * 4) / n.pageBytes);
      const k = res.indexOf(p);
      if (k >= 0) res.splice(k, 1);
      else {
        faults++;
        if (res.length >= n.frames) res.shift();
      }
      res.push(p);
    }
    return { faults, res };
  };
  it('matches a naive per-access LRU on a grid, including the final resident set', () => {
    for (const rows of [1, 3, 16])
      for (const cols of [1, 3, 16])
        for (const pageBytes of [64, 256, 4096])
          for (const frames of [1, 3, 8])
            for (const order of ['row', 'col'] as const) {
              const inp = { rows, cols, pageBytes, frames, order };
              const b = brute(inp);
              expect(countFaults(inp).faults).toBe(b.faults);
              const t = simulateArray(inp);
              expect(t.at(-1)!.state.faults).toBe(b.faults);
              expect(t.at(-1)!.state.resident).toEqual(b.res);
            }
  });
  it('keeps the final resident set right under truncation', () => {
    const inp = { rows: 64, cols: 64, pageBytes: 64, frames: 3, order: 'col' as const };
    expect(simulateArray(inp).at(-1)!.state.resident).toEqual(brute(inp).res);
  });
});

describe('I/O interlock', () => {
  it('without the pin bit the DMA lands in C’s frame', () => {
    const s = simulatePin({ locked: false }).at(-1)!.state;
    expect(s.corrupted).toBe(true);
    expect(s.frames[1]!.owner).toBe('C');
  });

  it('with the pin bit the buffer frame is skipped and the transfer is correct', () => {
    const t = simulatePin({ locked: true });
    const s = t.at(-1)!.state;
    expect(s.corrupted).toBe(false);
    expect(s.frames[1]).toMatchObject({ owner: 'A', pinned: false });
    expect(t.map((x) => x.state.stage)).toContain('skip');
    expect(s.frames.filter((f) => f.page === 'C1')).toHaveLength(1);
    expect(s.frames[0]!.page).toBe('C1'); // the next-oldest frame, A0, was the victim
  });

  // S-virtual-memory-10: the stage now shows each frame's last-use time, so the LRU claims in the
  // narration must match those times
  it('the frames the narration calls least recently used have the oldest shown times', () => {
    for (const locked of [false, true]) {
      for (const step of simulatePin({ locked })) {
        const { key, params } = step.narration;
        const frames = step.state.frames;
        const oldest = (fs: typeof frames) => Math.min(...fs.map((f) => f.last));
        if (key === 'pin.skip' || key === 'pin.victimBuffer')
          expect(frames[Number(params!.f)]!.last, key).toBe(oldest(frames));
        if (key === 'pin.victimOther')
          expect(frames[Number(params!.f)]!.last).toBe(oldest(frames.filter((f) => !f.pinned)));
      }
    }
  });
});

describe('TLB reach', () => {
  it('64 entries × 4 KB = 256 KB; × 2 MB = 128 MB', () => {
    expect(tlbReach({ entries: 64, pageBytes: PAGE_BYTES[0], workingSetMb: 256 }).reachBytes).toBe(
      256 * 1024,
    );
    expect(tlbReach({ entries: 64, pageBytes: PAGE_BYTES[1], workingSetMb: 256 }).coverage).toBe(
      0.5,
    );
  });
  it('is total on garbage and formats bytes', () => {
    expect(() => tlbReach({ entries: NaN, pageBytes: 7, workingSetMb: -1 })).not.toThrow();
    expect(formatBytes(2 * 1024 * 1024)).toBe('2 MB');
  });
});

describe('presets', () => {
  it('emit valid strings keys and marks', () => {
    for (const p of ARRAY_PRESETS)
      for (const s of simulateArray(p.input)) {
        expect(strings.en).toHaveProperty(s.narration.key);
        for (const m of s.marks ?? []) expect(arrayCode.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    for (const p of PIN_PRESETS)
      for (const s of simulatePin(p.input)) {
        expect(strings.en).toHaveProperty(s.narration.key);
        for (const m of s.marks ?? []) expect(pinCode.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('frame_unpin() is highlighted only when the buffer was pinned', () => {
    for (const p of PIN_PRESETS) {
      const end = simulatePin(p.input).at(-1)!;
      if (end.narration.key === 'pin.completeOk') expect(end.marks).toEqual(['unpin', 'complete']);
      if (end.narration.key === 'pin.completeBad') expect(end.marks).toEqual(['complete']);
    }
    expect(pinCode.marks.unpin).toHaveLength(1);
  });

  // L-virtual-memory-32: 0.024 % and 0.006 % coverage were shown as a red “0%”
  it('shows a tiny TLB coverage with significant digits instead of 0%', () => {
    const big = tlbReach({ entries: 4096, pageBytes: PAGE_BYTES[0], workingSetMb: 65536 });
    expect(coveragePercent(big.coverage, 'en')).toBe('0.024%');
    const small = tlbReach({ entries: 4, pageBytes: PAGE_BYTES[0], workingSetMb: 256 });
    expect(coveragePercent(small.coverage, 'en')).toBe('0.0061%');
    expect(coveragePercent(1e-7, 'en')).toBe('< 0.001%');
    expect(coveragePercent(0.256, 'en')).toBe('25.6%');
    expect(coveragePercent(1, 'en')).toBe('100%');
  });
});

import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INPUT,
  LIMITS,
  PATHS,
  chunkCurve,
  coalesceCurve,
  compareAllPaths,
  compute,
  normalize,
  type IoPath,
} from './engine';
import { PRESETS } from './presets';

describe('io-performance presets and closed-form calculations', () => {
  it('small-4k preset matches 60% / 55% / 42.5% / 37.5% across all 4 paths', () => {
    const cmp = compareAllPaths(PRESETS.find((p) => p.id === 'small-4k')!.input);
    expect(cmp['read-write'].opsPerSec).toBe(125_000);
    expect(cmp['read-write'].irqRate).toBe(125_000);
    expect(cmp['read-write'].switchCpuPct).toBeCloseTo(25, 6);
    expect(cmp['read-write'].copyCpuPct).toBeCloseTo(10, 6);
    expect(cmp['read-write'].irqCpuPct).toBeCloseTo(25, 6);
    expect(cmp['read-write'].totalCpuPct).toBeCloseTo(60, 6);
    expect(cmp['read-write'].avgCoalesceWaitUs).toBe(0);

    expect(cmp['mmap-write'].totalCpuPct).toBeCloseTo(55, 6);
    expect(cmp.sendfile.totalCpuPct).toBeCloseTo(42.5, 6);
    expect(cmp['sendfile-sg'].totalCpuPct).toBeCloseTo(37.5, 6);
    expect(cmp['sendfile-sg'].copyCpuPct).toBe(0);
  });

  it('nic-storm, large-64k, and coalesced-4k presets match exact saturation and coalescing math', () => {
    const storm = compute(PRESETS.find((p) => p.id === 'nic-storm')!.input, 'read-write');
    expect(storm.opsPerSec).toBe(1_000_000);
    expect(storm.totalCpuPct).toBeCloseTo(420, 6);
    expect(storm.saturated).toBe(true);
    expect(storm.maxThroughputMBs).toBeCloseTo(100_000 / 420, 6);

    const large = compareAllPaths(PRESETS.find((p) => p.id === 'large-64k')!.input);
    expect(large['read-write'].copyCpuPct).toBeCloseTo(40, 6);
    expect(large['read-write'].totalCpuPct).toBeCloseTo(47.03125, 6);
    expect(large['sendfile-sg'].totalCpuPct).toBeCloseTo(3.90625, 6);

    const coal = compareAllPaths(PRESETS.find((p) => p.id === 'coalesced-4k')!.input);
    expect(coal['read-write'].irqRate).toBe(15_625);
    expect(coal['read-write'].avgCoalesceWaitUs).toBeCloseTo(30, 6);
    expect(coal['read-write'].maxCoalesceWaitUs).toBeCloseTo(60, 6);
    expect(coal['read-write'].totalCpuPct).toBeCloseTo(73.125, 6);
    expect(coal['sendfile-sg'].totalCpuPct).toBeCloseTo(28.125, 6);
  });
});

describe('io-performance monotonicity and normalization invariants', () => {
  it('zero-copy ordering holds, larger chunks cut switch/IRQ CPU while keeping copy CPU fixed, and curves are monotonic', () => {
    for (const rateMBs of [100, 1000]) {
      for (const chunkKB of [1, 4, 64]) {
        for (const coalesce of [1, 8, 32]) {
          const inp = { ...DEFAULT_INPUT, rateMBs, chunkKB, coalesce };
          const cmp = compareAllPaths(inp);
          expect(cmp['sendfile-sg'].totalCpuPct).toBeLessThanOrEqual(cmp.sendfile.totalCpuPct);
          expect(cmp.sendfile.totalCpuPct).toBeLessThanOrEqual(cmp['mmap-write'].totalCpuPct);
          expect(cmp['mmap-write'].totalCpuPct).toBeLessThanOrEqual(cmp['read-write'].totalCpuPct);

          for (const p of PATHS) {
            const capRes = compute({ ...inp, rateMBs: cmp[p].maxThroughputMBs }, p);
            if (
              cmp[p].maxThroughputMBs >= LIMITS.rateMBs[0] &&
              cmp[p].maxThroughputMBs <= LIMITS.rateMBs[1]
            ) {
              expect(capRes.totalCpuPct).toBeCloseTo(100, 3);
            }
          }
        }
      }
    }

    const smallChunk = compute({ ...DEFAULT_INPUT, chunkKB: 4 }, 'read-write');
    const bigChunk = compute({ ...DEFAULT_INPUT, chunkKB: 64 }, 'read-write');
    expect(bigChunk.copyCpuPct).toBeCloseTo(smallChunk.copyCpuPct, 8);
    expect(bigChunk.switchCpuPct).toBeLessThan(smallChunk.switchCpuPct);
    expect(bigChunk.irqCpuPct).toBeLessThan(smallChunk.irqCpuPct);

    const k1 = compute({ ...DEFAULT_INPUT, coalesce: 1 }, 'sendfile-sg');
    const k16 = compute({ ...DEFAULT_INPUT, coalesce: 16 }, 'sendfile-sg');
    expect(k16.irqCpuPct).toBeCloseTo(k1.irqCpuPct / 16, 8);
    expect(k16.avgCoalesceWaitUs).toBeGreaterThan(k1.avgCoalesceWaitUs);

    for (const p of PATHS) {
      const cc = chunkCurve(DEFAULT_INPUT, p);
      for (let i = 1; i < cc.length; i++) {
        expect(cc[i]![1]).toBeLessThanOrEqual(cc[i - 1]![1] + 1e-9);
      }
      const kc = coalesceCurve(DEFAULT_INPUT, p);
      for (let i = 1; i < kc.length; i++) {
        expect(kc[i]![1]).toBeLessThanOrEqual(kc[i - 1]![1] + 1e-9);
      }
    }
  });

  it('normalizes and clamps malformed or extreme inputs safely', () => {
    expect(
      normalize({
        rateMBs: NaN,
        chunkKB: 9999,
        switchUs: -3,
        memCopyGBs: Infinity,
        irqUs: 0,
        coalesce: 15.6,
      }),
    ).toEqual({
      rateMBs: DEFAULT_INPUT.rateMBs,
      chunkKB: LIMITS.chunkKB[1],
      switchUs: LIMITS.switchUs[0],
      memCopyGBs: DEFAULT_INPUT.memCopyGBs,
      irqUs: LIMITS.irqUs[0],
      coalesce: 16,
    });
    expect(() => compute(normalize(null), 'bad' as IoPath)).not.toThrow();
    expect(compute(normalize(null), 'bad' as IoPath).path).toBe('read-write');
  });
});

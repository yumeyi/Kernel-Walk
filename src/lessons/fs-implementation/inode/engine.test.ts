import { describe, expect, it } from 'vitest';
import {
  BLOCK_SIZES,
  LIMITS,
  POINTER_SIZES,
  capacity,
  fanout,
  group,
  human,
  indexBlocks,
  locate,
  maxBlocks,
  maxBlocksWithIndex,
  maxBytes,
  overhead,
  pct,
  pointerLimited,
  normalize,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const classic: Input = { blockSize: 4096, pointerSize: 4, direct: 12, offset: 0 };

describe('inode multilevel index', () => {
  it('textbook values: 4 KiB blocks, 4-byte pointers, 12 direct', () => {
    expect(fanout(classic)).toBe(1024n);
    const c = capacity(classic);
    expect(c.direct * 4096n).toBe(48n * 1024n); // 48 KiB
    expect(c.single * 4096n).toBe(4n * 1024n * 1024n); // 4 MiB
    expect(c.double * 4096n).toBe(4n * 1024n ** 3n); // 4 GiB
    expect(c.triple * 4096n).toBe(4n * 1024n ** 4n); // 4 TiB
    expect(maxBytes(classic)).toBe((12n + 1024n + 1024n ** 2n + 1024n ** 3n) * 4096n);
    expect(human(maxBytes(classic))).toBe('4 TiB');
  });
  it('locates offsets at every level boundary with the right read counts', () => {
    const at = (offset: number) => locate({ ...classic, offset });
    expect(at(0)).toMatchObject({ level: 'direct', reads: 1 });
    expect(at(12 * 4096 - 1)).toMatchObject({ level: 'direct' });
    expect(at(12 * 4096)).toMatchObject({ level: 'single', reads: 2, path: [0n] });
    expect(at((12 + 1024) * 4096)).toMatchObject({ level: 'double', reads: 3, path: [0n, 0n] });
    expect(at((12 + 1024 + 1024 * 1024) * 4096)).toMatchObject({
      level: 'triple',
      reads: 4,
      path: [0n, 0n, 0n],
    });
    expect(at((12 + 1024 + 1024 * 1024) * 4096 - 1).level).toBe('double');
  });
  it('a file beyond the maximum is reported as unreachable', () => {
    const tiny: Input = { blockSize: 512, pointerSize: 8, direct: 0, offset: LIMITS.maxOffset };
    expect(locate(tiny).level).toBe('beyond');
  });
  it('exact BigInt maths at the extreme corner and formatting helpers', () => {
    const wide: Input = { blockSize: 65536, pointerSize: 8, direct: 24, offset: 0 };
    expect(fanout(wide)).toBe(8192n);
    expect(maxBytes(wide) > 2n ** 53n).toBe(true);
    // 2-byte pointers name at most 2^16 blocks, whatever the tree could reach
    const narrow: Input = { blockSize: 65536, pointerSize: 2, direct: 24, offset: 0 };
    expect(pointerLimited(narrow)).toBe(true);
    expect(maxBytes(narrow)).toBe(65536n * 65536n);
    expect(locate({ ...narrow, offset: 65536 * 65536 }).level).toBe('beyond');
    // 4-byte pointers stop being enough at 8 KiB blocks (tree > 2^32 blocks)
    expect(pointerLimited({ ...narrow, blockSize: 4096, pointerSize: 4 })).toBe(false);
    expect(pointerLimited({ ...narrow, blockSize: 8192, pointerSize: 4 })).toBe(true);
    expect(group(1234567n)).toBe('1,234,567');
    expect(human(1536n)).toBe('1.5 KiB');
    // Integer results keep their trailing zeros (130 MiB, 640 KiB).
    expect(human(136_353_792n)).toBe('130 MiB');
    expect(human(655_360n)).toBe('640 KiB');
    expect(human(1_048_576n * 10n)).toBe('10 MiB');
  });
  it('normalizes junk input; every preset is valid at every legal size', () => {
    expect(normalize({ blockSize: 3, pointerSize: 5, direct: -4, offset: NaN })).toEqual({
      blockSize: 4096,
      pointerSize: 4,
      direct: 0,
      offset: 0,
    });
    for (const p of PRESETS) expect(normalize(p.input)).toEqual(p.input);
    for (const b of BLOCK_SIZES)
      for (const ps of POINTER_SIZES) {
        const i = { blockSize: b, pointerSize: ps, direct: 24, offset: 1e12 };
        expect(() => locate(i)).not.toThrow();
        expect(maxBytes(i) > 0n).toBe(true);
      }
  });
});

describe('index-block overhead (S-fs-implementation-11)', () => {
  /** Count the distinct index blocks the first n data blocks touch, block by block. */
  const brute = (i: Input, n: number) => {
    const nodes = new Set<string>();
    for (let k = 0; k < n; k++) {
      const loc = locate({ ...i, offset: k * i.blockSize });
      // every proper prefix of the path is one index block (the root of the level included)
      for (let d = 0; d < loc.path.length; d++)
        nodes.add(`${loc.level}:${loc.path.slice(0, d).join('/')}`);
    }
    return BigInt(nodes.size);
  };

  it('matches a block-by-block count through every level', () => {
    const tiny: Input = { blockSize: 512, pointerSize: 8, direct: 3, offset: 0 }; // p = 64
    for (const n of [0, 1, 3, 4, 67, 68, 131, 132, 4163, 4164, 4228, 4229, 8400])
      expect(indexBlocks(tiny, BigInt(n)), `n=${n}`).toBe(brute(tiny, n));
  });

  it('classic layout: the preset file and the ≈ 1/p rule', () => {
    const o = overhead(PRESETS[0]!.input)!;
    // 100,000,000 B ends in block 24,414: 12 direct, 1 single, double root + 23 second-level
    expect(o.fileBlocks).toBe(24_415n);
    expect(o.fileIndex).toBe(25n);
    expect(o.onPath).toBe(2);
    expect(pct(o.filePct)).toBe('0.102%');
    // a file that fills the whole tree pays about 1/p
    const full = Number(indexBlocks(classic, maxBlocks(classic))) / Number(maxBlocks(classic));
    expect(full).toBeCloseTo(1 / 1023, 6);
    expect(overhead({ ...classic, offset: 100 })).toMatchObject({ onPath: 0, fileIndex: 0n });
    expect(overhead({ ...classic, pointerSize: 2, blockSize: 512, offset: 1e12 })).toBeNull();
  });

  it('with 2-byte pointers the index blocks share the 65,536 block numbers (L-fs-implementation-30)', () => {
    const i: Input = { blockSize: 512, pointerSize: 2, direct: 10, offset: 0 }; // p = 256
    const data = maxBlocksWithIndex(i);
    expect(data + indexBlocks(i, data)).toBeLessThanOrEqual(65_536n);
    expect(data + 1n + indexBlocks(i, data + 1n)).toBeGreaterThan(65_536n);
    expect(data).toBe(65_280n); // + 256 index blocks = 65,536
    // not pointer-limited: the bound is the tree itself
    expect(maxBlocksWithIndex(classic)).toBe(maxBlocks(classic));
  });

  it('formats percentages without fake zeros', () => {
    expect(pct(0)).toBe('0%');
    expect(pct(0.0001)).toBe('< 0.001%');
    expect(pct(100)).toBe('100%');
  });
});

describe('Fix16 inode findings', () => {
  it('L-U23-02: a narrow-pointer file whose index blocks do not fit is flagged', () => {
    const base = { blockSize: 512, pointerSize: 2, direct: 10 } as const;
    expect(overhead({ ...base, offset: 33_490_944 })!.fits).toBe(false);
    expect(overhead({ ...base, offset: 33_423_359 })!.fits).toBe(true);
    // wide pointers: every reachable file fits
    expect(overhead({ blockSize: 4096, pointerSize: 4, direct: 12, offset: 1e9 })!.fits).toBe(true);
  });

  it('L-U23-02/03: the stage says the maximum is an upper bound; the en formula line is short', () => {
    expect(strings.en['m.maxLimited']).toContain('an upper bound');
    expect(strings['zh-TW']['m.maxLimited']).toContain('上限');
    expect(strings.en['f.limit'].length).toBeLessThanOrEqual(78);
    expect(strings.en['f.limit']).toContain('an upper bound');
  });
});

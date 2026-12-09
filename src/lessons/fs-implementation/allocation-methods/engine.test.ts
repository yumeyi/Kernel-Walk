import { describe, expect, it } from 'vitest';
import {
  DISK,
  LIMITS,
  METHODS,
  compareMethods,
  extentsOf,
  freeRuns,
  metricsOf,
  readCost,
  runsOf,
  simulate,
  type Action,
  type AllocInput,
  type Method,
  nextFileName,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (method: Method, actions: Action[], occupied: number[] = []) =>
  simulate({ method, occupied, actions }).at(-1)!.state;
const create = (name: string, size: number): Action => ({ kind: 'create', name, size });

describe('allocation-methods engine', () => {
  it('random read of logical block k: 1 access for contiguous/extent/FAT, k+1 for linked, 2 for indexed', () => {
    const actions: Action[] = [create('A', 12), { kind: 'read', name: 'A', block: 10 }];
    expect(run('contiguous', actions).accesses).toBe(1);
    expect(run('extent', actions).accesses).toBe(1);
    expect(run('linked', actions).accesses).toBe(11);
    expect(run('fat', actions).accesses).toBe(1);
    expect(run('fat', actions).memoryHops).toBe(10);
    // 12 data blocks do not fit one index block (capacity 10), so use a 9-block file there
    const idx = run('indexed', [create('A', 9), { kind: 'read', name: 'A', block: 8 }]);
    expect(idx.accesses).toBe(2);
    expect(idx.path).toHaveLength(2);
    for (const m of METHODS)
      expect(readCost(m, 10)).toBe(m === 'linked' ? 11 : m === 'indexed' ? 2 : 1);
  });

  it('linked read path is the chain from the first block to block k, in order', () => {
    const s = run('linked', [
      create('A', 4),
      create('B', 2),
      { kind: 'read', name: 'A', block: 3 },
    ]);
    expect(s.path).toEqual([0, 1, 2, 3]);
  });

  it('contiguous allocation suffers external fragmentation; the other methods do not', () => {
    const actions: Action[] = [
      create('A', 8),
      create('B', 8),
      create('C', 8),
      create('D', 6),
      { kind: 'delete', name: 'A' },
      { kind: 'delete', name: 'C' },
      create('E', 10),
    ];
    const results = Object.fromEntries(
      compareMethods({ method: 'contiguous', occupied: [], actions }).map((r) => [
        r.method,
        r.state,
      ]),
    );
    // 18 blocks free in runs of 8, 8 and 2 → contiguous fails although 18 ≥ 10
    expect(results.contiguous!.failed).toBe(true);
    expect(results.contiguous!.files.map((f) => f.name)).toEqual(['B', 'D']);
    for (const m of ['extent', 'linked'] as const) {
      expect(results[m]!.failed, m).toBe(false);
      expect(results[m]!.files.find((f) => f.name === 'E')!.blocks).toHaveLength(10);
    }
    expect(results.extent!.files.find((f) => f.name === 'E')!.fragments).toBe(2);
    // linked takes the lowest free blocks, so it is fragmented too (no problem for it)
    expect(results.linked!.files.find((f) => f.name === 'E')!.fragments).toBe(2);
  });

  it('growing a contiguous file relocates it when the next block is taken', () => {
    const s = run('contiguous', [
      create('A', 3),
      create('B', 3),
      { kind: 'extend', name: 'A', blocks: 2 },
    ]);
    expect(s.copied).toBe(3);
    expect(s.files.find((f) => f.name === 'A')!.blocks).toEqual([6, 7, 8, 9, 10]);
    const grown = run('contiguous', [create('A', 3), { kind: 'extend', name: 'A', blocks: 2 }]);
    expect(grown.copied).toBe(0);
    expect(grown.files[0]!.blocks).toEqual([0, 1, 2, 3, 4]);
  });

  it('linked/FAT/indexed grow by taking any free block and never copy', () => {
    for (const m of ['linked', 'fat', 'indexed', 'extent'] as const) {
      const s = run(m, [create('A', 3), create('B', 3), { kind: 'extend', name: 'A', blocks: 2 }]);
      expect(s.copied, m).toBe(0);
      expect(s.files.find((f) => f.name === 'A')!.blocks, m).toHaveLength(5);
    }
  });

  it('indexed files cost one extra block and cannot exceed the index capacity', () => {
    const s = run('indexed', [create('A', 5)]);
    expect(metricsOf(s).metadata).toBe(1);
    expect(s.files[0]!.indexBlock).toBe(0);
    const big = run('indexed', [create('A', DISK.indexCapacity + 1)]);
    expect(big.failed).toBe(true);
    expect(big.files).toHaveLength(0);
    const grow = run('indexed', [create('A', 8), { kind: 'extend', name: 'A', blocks: 3 }]);
    expect(grow.failed).toBe(true);
  });

  it('FAT reserves blocks for the table', () => {
    const s = run('fat', [create('A', 3)]);
    expect(s.files[0]!.blocks).toEqual([2, 3, 4]);
    expect(metricsOf(s).metadata).toBe(DISK.fatBlocks);
  });

  it('keeps the disk consistent: every file block is marked, no block is shared, free count adds up', () => {
    for (const m of METHODS) {
      const s = run(m, [
        create('A', 4),
        create('B', 5),
        { kind: 'delete', name: 'A' },
        create('C', 3),
        { kind: 'extend', name: 'B', blocks: 2 },
        create('D', 4),
        { kind: 'delete', name: 'C' },
      ]);
      const owned = new Set<number>();
      for (const f of s.files) {
        for (const b of f.blocks) {
          expect(owned.has(b), `${m}: block ${b} shared`).toBe(false);
          owned.add(b);
          expect(s.cells[b]).toEqual({ kind: 'data', file: f.name, logical: f.blocks.indexOf(b) });
        }
        if (f.indexBlock !== null) {
          expect(owned.has(f.indexBlock)).toBe(false);
          owned.add(f.indexBlock);
        }
      }
      const marked = s.cells.filter((c) => c.kind === 'data' || c.kind === 'index').length;
      expect(marked).toBe(owned.size);
      const reserved = s.cells.filter((c) => c.kind === 'fat' || c.kind === 'other').length;
      expect(metricsOf(s).free + owned.size + reserved).toBe(DISK.blocks);
    }
  });

  it('rejects duplicates, unknown files, bad block numbers and oversize requests without changing the disk', () => {
    const s = run('linked', [
      create('A', 2),
      create('A', 2),
      { kind: 'delete', name: 'Q' },
      { kind: 'read', name: 'A', block: 5 },
      { kind: 'read', name: 'A', block: NaN },
      create('B', 999),
    ]);
    expect(s.files.map((f) => f.name)).toEqual(['A', 'B']);
    expect(s.files.find((f) => f.name === 'B')!.blocks).toHaveLength(LIMITS.maxFileBlocks);
  });

  it('fragments follow the logical order of the blocks, not their sorted order', () => {
    // B is extended into lower-numbered blocks after A was deleted: logical order 2,3,0,1
    const s = run('extent', [
      create('A', 2),
      create('B', 2),
      create('C', 2),
      { kind: 'delete', name: 'A' },
      { kind: 'extend', name: 'B', blocks: 2 },
    ]);
    const b = s.files.find((f) => f.name === 'B')!;
    expect(b.blocks).toEqual([2, 3, 0, 1]);
    expect(b.fragments).toBe(2);
    expect(extentsOf(b.blocks)).toEqual([
      { start: 2, length: 2 },
      { start: 0, length: 2 },
    ]);
  });

  it('helpers: runs and free runs', () => {
    expect(runsOf([1, 2, 3, 7, 8, 20])).toBe(3);
    expect(runsOf([])).toBe(0);
    expect(freeRuns(run('contiguous', [create('A', 4)]).cells)[0]).toEqual({
      start: 4,
      length: 28,
    });
  });

  it('never throws on wild input', () => {
    const wild: AllocInput = {
      method: 'zzz' as Method,
      occupied: [-1, 5, 5, 999, 1.5],
      actions: Array.from({ length: 200 }, (_, i): Action =>
        i % 3 === 0
          ? create(`F${i % 7}`, i % 40)
          : i % 3 === 1
            ? { kind: 'extend', name: `F${i % 7}`, blocks: i }
            : { kind: 'delete', name: `F${i % 5}` },
      ),
    };
    expect(simulate(wild)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset emits valid string keys and code marks for every method', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const method of METHODS) {
        const code = codeFor(method);
        for (const step of simulate({ ...p.input, method })) {
          expect(keys.has(step.narration.key), step.narration.key).toBe(true);
          for (const m of step.marks ?? [])
            expect(code.marks[m], `${p.id}/${method}:${m}`).toBeDefined();
        }
      }
    }
  });
  it('reading the first linked block is not narrated as a walk over blocks 0 … 0', () => {
    const t = simulate({
      method: 'linked',
      occupied: [],
      actions: [create('A', 3), { kind: 'read', name: 'A', block: 0 }],
    });
    expect(t.at(-1)!.narration.key).toBe('n.readLinkedFirst');
    for (const v of Object.values(strings.en))
      expect(v).not.toMatch(
        /\{size\} blocks\)|\{k\} hops|only \{free\} are|\{size\} block\(s\) become/,
      );
  });
});

describe('Fix4 allocation-methods findings', () => {
  const trace = (method: Method, actions: Action[]) => simulate({ method, occupied: [], actions });
  const last = (method: Method, actions: Action[]) => trace(method, actions).at(-1)!;
  const lineOf = (method: Method, m: string) =>
    (codeFor(method).marks[m] ?? []).map((n) => codeFor(method).code.split('\n')[n - 1]!);

  it('in-place growth and relocation light their own lines; refusals light only the check (L-fs-implementation-10)', () => {
    const inPlace = last('contiguous', [create('A', 2), { kind: 'extend', name: 'A', blocks: 2 }]);
    expect(inPlace.narration.key).toBe('n.extendInPlace');
    expect(inPlace.marks).toEqual(['extend', 'extend-inplace']);
    const moved = last('contiguous', [
      create('A', 2),
      create('B', 2),
      { kind: 'extend', name: 'A', blocks: 2 },
    ]);
    expect(moved.narration.key).toBe('n.extendMove');
    expect(moved.marks).toEqual(['extend', 'relocate']);
    for (const method of METHODS) {
      expect(last(method, [create('A', 1), create('A', 1)]).marks).toEqual(['exists']);
      expect(lineOf(method, 'exists').join()).toContain('lookup(name)');
      expect(last(method, [{ kind: 'read', name: 'Q', block: 0 }]).marks).toEqual([]);
      expect(last(method, [create('A', 2), { kind: 'read', name: 'A', block: 5 }]).marks).toEqual([
        'badblock',
      ]);
    }
  });

  it('the extent listing does not cap a file at 8 extents (L-fs-implementation-09)', () => {
    expect(codeFor('extent').code).not.toContain('ext[8]');
  });

  it('an indexed create that does not fit names the extra index block (L-fs-implementation-11)', () => {
    // 32 blocks: three 9-block files take 3 × (9 + 1) = 30, leaving 2 free
    const r = last('indexed', [create('A', 9), create('B', 9), create('C', 9), create('E', 2)]);
    expect(r.narration.key).toBe('n.failFullIndexed');
    expect(r.narration.params).toMatchObject({ size: 2, total: 3, free: 2 });
    expect(strings.en['n.failFullIndexed']).toContain('+ 1 index');
  });

  it('counts a sentence names are passed as n, so 1 reads in the singular (phase 4 plural)', () => {
    const ext = last('extent', [create('A', 3)]);
    expect(ext.narration).toMatchObject({ key: 'n.createExtent', params: { n: 1 } });
    expect(strings.en['n.createExtent.one']).toContain('1 extent');
    const bad = last('linked', [create('A', 1), { kind: 'read', name: 'A', block: 4 }]);
    expect(bad.narration).toMatchObject({ key: 'n.badBlock', params: { n: 1, block: 4 } });
  });

  it('with A–Z taken there is no next name (L-fs-implementation-08)', () => {
    const many: Action[] = Array.from({ length: 26 }, (_, i) =>
      create(String.fromCharCode(65 + i), 1),
    );
    const s = simulate({ method: 'linked', occupied: [], actions: many }).at(-1)!.state;
    expect(s.files).toHaveLength(26);
    expect(nextFileName(s)).toBeNull();
  });

  it('Fix7: a relocating contiguous file counts its own blocks as free, so it may overlap its old place', () => {
    const s = run('contiguous', [
      create('X', 2),
      create('A', 3),
      create('B', 1),
      { kind: 'delete', name: 'X' },
      { kind: 'extend', name: 'A', blocks: 2 },
    ]);
    expect(s.copied).toBe(3);
    expect(s.files.find((f) => f.name === 'A')!.blocks).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('Fix16 allocation-methods findings', () => {
  const trace = (method: Method, actions: Action[], occupied: number[] = []) =>
    simulate({ method, occupied, actions });
  const lineOf = (method: Method, mark: string) =>
    codeFor(method).code.split('\n')[codeFor(method).marks[mark]![0]! - 1]!;

  it('L-U22-01: a relocation says the blocks right behind are not all free, not “taken”', () => {
    // C ends at the last block of the disk
    const end = trace('contiguous', [
      create('A', 5),
      create('B', 24),
      create('C', 3),
      { kind: 'delete', name: 'A' },
      { kind: 'extend', name: 'C', blocks: 1 },
    ]).at(-1)!;
    expect(end.narration).toMatchObject({ key: 'n.extendMove', params: { n: 1 } });
    // the block right behind A is free, but not all 3 are
    const partial = trace('contiguous', [
      create('A', 3),
      create('B', 1),
      create('C', 2),
      { kind: 'delete', name: 'B' },
      { kind: 'extend', name: 'A', blocks: 3 },
    ]).at(-1)!;
    expect(partial.narration.key).toBe('n.extendMove');
    for (const k of ['n.extendMove', 'n.extendMove.one'] as const)
      expect(strings.en[k]).not.toContain('taken');
    expect(strings['zh-TW']['n.extendMove']).not.toContain('已被占用');
  });

  it('L-U22-02: extending without enough space lights the free-space check of extend()', () => {
    for (const method of ['extent', 'linked', 'fat', 'indexed'] as const) {
      const occupied = Array.from({ length: DISK.blocks }, (_, i) => i).filter((b) => b > 3);
      const t = trace(method, [create('A', 1), { kind: 'extend', name: 'A', blocks: 8 }], occupied);
      const last = t.at(-1)!;
      expect(last.narration.key, method).toBe('n.failFull');
      expect(last.marks, method).toEqual(['fail-grow']);
      expect(lineOf(method, 'fail-grow')).toContain('free_blocks() < n');
    }
  });

  it('L-U22-03: the two branches of extent growth light different lines', () => {
    const t = trace('extent', [
      create('A', 2),
      create('B', 1),
      { kind: 'extend', name: 'B', blocks: 1 },
      { kind: 'extend', name: 'A', blocks: 1 },
    ]);
    // B grows into the free block 3; A's next block (2) is B's
    expect(t[3]!.marks).toEqual(['extend', 'extent', 'grow-last']);
    expect(t[4]!.marks).toEqual(['extend', 'extent', 'new-extents']);
    expect(lineOf('extent', 'grow-last')).toContain('grow_last_extent');
    expect(lineOf('extent', 'new-extents')).toContain('add_lowest_free_blocks');
  });
});

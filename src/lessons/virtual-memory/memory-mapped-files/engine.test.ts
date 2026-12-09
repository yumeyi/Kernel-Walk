import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  FILE_PAGES,
  FRAMES,
  MAX_OPS,
  formatOps,
  normalize,
  parseOps,
  simulate,
  type MapState,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (ops: string) => simulate({ ops: parseOps(ops) });
const last = (ops: string): MapState => run(ops).at(-1)!.state;
const unmapStep = (ops: string) =>
  run(ops).find((step) => step.narration.key === 'step.unmap')!.narration;

describe('memory-mapped files', () => {
  it('mmap alone reads nothing', () => {
    const s = last('map A shared');
    expect(s.stats.diskReads).toBe(0);
    expect(s.pte.A.every((e) => !e.present)).toBe(true);
  });

  it('first touch is a major fault, second process touching the same page a minor one', () => {
    const s = last('map A shared, map B shared, A:R:1, B:R:1');
    expect(s.stats).toMatchObject({ majorFaults: 1, minorFaults: 1, diskReads: 1 });
    expect(s.pte.A[1]!.frame).toBe(s.pte.B[1]!.frame);
  });

  it('a mapped hit costs no fault and no syscall', () => {
    const s = last('map A shared, A:R:0, A:R:0, A:R:0');
    expect(s.stats.majorFaults + s.stats.minorFaults).toBe(1);
    expect(s.stats.syscalls).toBe(1); // only the mmap() call itself
  });

  it('shared write is visible to the other process; dirty until msync', () => {
    const t = run('map A shared, map B shared, B:W:1, A:R:1');
    const s = t.at(-1)!.state;
    const f = s.cache[1]!;
    expect(s.frames[f]).toMatchObject({ version: 2, dirty: true });
    expect(s.disk[1]).toBe(1);
    const seen = t.filter((x) => x.state.stage === 'mapped' || x.state.stage === 'ok').at(-1)!;
    expect(seen.state.seen).toBe(2);
  });

  it('msync writes dirty pages and re-protects so the next store faults again', () => {
    const s = last('map A shared, A:W:1, msync, A:W:1');
    expect(s.stats.diskWrites).toBe(1);
    expect(s.stats.minorFaults).toBe(1); // the wp fault after msync (first access was the major fault)
    expect(s.frames[s.cache[1]!]!.dirty).toBe(true);
    expect(s.frames[s.cache[1]!]!.version).toBe(3);
  });

  it('msync with nothing dirty writes nothing', () => {
    expect(last('map A shared, A:R:0, msync').stats.diskWrites).toBe(0);
  });

  it('private write copies and never reaches the file or the other process', () => {
    const s = last('map A shared, map B private, A:R:2, B:W:2');
    expect(s.stats.cowCopies).toBe(1);
    const cf = s.cache[2]!;
    expect(s.frames[cf]).toMatchObject({ version: 1, dirty: false });
    expect(s.frames[s.pte.B[2]!.frame!]).toMatchObject({ kind: 'private', owner: 'B' });
    expect(s.frames[s.pte.A[2]!.frame!]!.version).toBe(1);
  });

  it('private write after a read goes through the write-protect path', () => {
    const s = last('map B private, B:R:0, B:W:0');
    expect(s.stats).toMatchObject({ cowCopies: 1, majorFaults: 1, minorFaults: 1 });
  });

  it('read() copies on every call; a mapped re-read does not', () => {
    const a = last('read A 0, read A 0');
    expect(a.stats).toMatchObject({ syscalls: 2, bufferCopies: 2, diskReads: 1 });
    const b = last('map A shared, A:R:0, A:R:0');
    expect(b.stats).toMatchObject({ syscalls: 1, bufferCopies: 0 });
  });

  it('write() updates the shared cache copy seen through a mapping', () => {
    const t = run('map A shared, A:R:3, write B 3, A:R:3');
    const s = t.at(-1)!.state;
    expect(s.frames[s.cache[3]!]).toMatchObject({ version: 2, dirty: true });
    expect(t.at(-2)!.state.seen).toBe(2);
  });

  it('unmap frees private copies but keeps the page cache', () => {
    const s = last('map A private, A:W:0, unmap A');
    expect(s.frames.filter((f) => f.kind === 'private')).toHaveLength(0);
    expect(s.cache[0]).not.toBeNull();
    expect(s.maps.A).toBeNull();
  });

  it('an unmapped access traps first; only the kernel looks up the mapping (Fix5 A2)', () => {
    const segv = run('A:R:0').find((x) => x.state.stage === 'segv')!;
    expect(segv.marks).toEqual(['trap', 'segv']);
    const mmu = code.code.slice(
      code.code.indexOf('void mem_access'),
      code.code.indexOf('void file_page_fault'),
    );
    expect(mmu).not.toContain('find_vma');
  });

  it('access without a mapping is a segfault; repeated map/unmap are ignored', () => {
    expect(run('A:R:0').map((x) => x.state.stage)).toContain('segv');
    const st = run('map A shared, map A shared, unmap B').map((x) => x.state.stage);
    expect(st.filter((x) => x === 'ignored')).toHaveLength(2);
  });

  it('never runs out of frames and never throws on worst-case scripts', () => {
    const ops: string[] = ['map A private', 'map B private'];
    for (let p = 0; p < FILE_PAGES; p++) ops.push(`A:W:${p}`, `B:W:${p}`);
    const t = simulate(normalize({ ops: parseOps(ops.join(',')) }));
    expect(t.length).toBeGreaterThan(0);
    const s = t.at(-1)!.state;
    expect(s.frames.filter((f) => f.kind !== 'free').length).toBeLessThanOrEqual(FRAMES);
    expect(() => simulate({ ops: Array(100).fill({ kind: 'sync' }) })).not.toThrow();
    expect(() =>
      simulate({ ops: [{ kind: 'access', pid: 'A', write: true, page: NaN }] }),
    ).not.toThrow();
  });

  it('caps operations and round-trips the text form', () => {
    expect(normalize({ ops: Array(40).fill({ kind: 'sync' }) }).ops).toHaveLength(MAX_OPS);
    const text = 'map A shared, B:W:1, read A 2, write B 0, msync, unmap A, map B private';
    expect(formatOps(parseOps(text))).toBe(
      'map A shared, B:W:1, read A 2, write B 0, msync, unmap A, map B private',
    );
  });

  it('a private mapping sees later shared writes until its own first store', () => {
    const t = run('map A shared, map B private, B:R:1, A:W:1, B:R:1, B:W:1, A:R:1');
    const seenAt = (i: number) => t.filter((x) => x.state.seen !== null)[i]!.state.seen;
    // seen values in order: B read v1, A write v2, B read v2, B private write v3, A read v2
    expect([0, 1, 2, 3, 4].map(seenAt)).toEqual([1, 2, 2, 3, 2]);
  });

  it('msync ignores private copies', () => {
    const s = last('map A private, A:W:0, msync');
    expect(s.stats.diskWrites).toBe(0);
    expect(s.pte.A[0]!.writable).toBe(true);
  });

  it('write() after msync re-dirties the page; the mapped entry stays read-only', () => {
    const s = last('map A shared, A:W:0, msync, write B 0');
    expect(s.frames[s.cache[0]!]!.dirty).toBe(true);
    expect(s.pte.A[0]!.writable).toBe(false);
  });

  it('a cache miss in read() is not a page fault of the caller', () => {
    const t = run('map A shared, read A 1');
    expect(t.map((x) => x.state.stage)).toContain('cache-miss');
    expect(t.at(-1)!.state.stats.majorFaults).toBe(0);
  });

  it('keeps its invariants over random scripts and never mutates old snapshots', () => {
    let seed = 12345;
    const rnd = (n: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed % n;
    };
    const words = [
      'map A shared',
      'map A private',
      'map B shared',
      'map B private',
      'unmap A',
      'unmap B',
      'msync',
    ];
    for (let k = 0; k < 200; k++) {
      const ops = Array.from({ length: MAX_OPS }, () => {
        const c = rnd(12);
        if (c < 7) return words[c]!;
        const pid = 'AB'[rnd(2)]!;
        const pg = rnd(FILE_PAGES);
        return c < 9 ? `${pid}:${'RW'[rnd(2)]}:${pg}` : `${c < 11 ? 'read' : 'write'} ${pid} ${pg}`;
      });
      const t = simulate({ ops: parseOps(ops.join(',')) });
      const snaps = t.map((x) => JSON.stringify(x.state));
      t.forEach((x, i) => {
        const s = x.state;
        expect(s.frames.filter((f) => f.kind !== 'free').length).toBeLessThanOrEqual(FRAMES);
        s.cache.forEach((f, p) => {
          if (f !== null) expect(s.frames[f]).toMatchObject({ kind: 'cache', page: p });
        });
        for (const pid of ['A', 'B'] as const)
          for (const e of s.pte[pid]) {
            if (!e.present) continue;
            const fr = s.frames[e.frame!]!;
            expect(fr.kind).not.toBe('free');
            if (fr.kind === 'private') expect(fr.owner).toBe(pid);
            if (e.writable && fr.kind === 'cache') expect(fr.dirty).toBe(true);
          }
        for (const v of Object.values(s.stats)) expect(v).toBeGreaterThanOrEqual(0);
        expect(JSON.stringify(s)).toBe(snaps[i]);
      });
    }
  });

  it('every preset emits valid strings keys and code marks, in order', () => {
    for (const p of PRESETS) {
      const t = simulate(p.input);
      for (const step of t) {
        expect(strings.en).toHaveProperty(step.narration.key);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
  it('each fault path highlights only its own branch; ignored map/unmap highlight nothing', () => {
    const expected: Record<string, string[]> = {
      'step.majorFault': ['trap', 'fault'],
      'step.minorFault': ['trap', 'fault', 'minor'],
      'step.wpShared': ['trap', 'wp'],
      'step.wpPrivate': ['trap', 'wp'],
      'step.mapRead': ['install-ro', 'restart-fault'],
      'step.mapWriteShared': ['install-rw', 'restart-fault'],
      'step.ignoreMap': [],
      'step.ignoreUnmap': [],
    };
    const seen = new Set<string>();
    for (const p of PRESETS)
      for (const st of simulate(p.input)) {
        const want = expected[st.narration.key];
        if (!want) continue;
        seen.add(st.narration.key);
        expect(st.marks, `${p.id}: ${st.narration.key}`).toEqual(want);
      }
    for (const st of [...run('map A shared, map A shared'), ...run('unmap B')]) {
      const want = expected[st.narration.key];
      if (want) {
        seen.add(st.narration.key);
        expect(st.marks).toEqual(want);
      }
    }
    expect([...seen].sort()).toEqual(Object.keys(expected).sort());
  });
  it('munmap narrates the freed private copies with n, so a single copy reads in the singular', () => {
    const one = unmapStep('map A private, A:W:1, unmap A');
    expect(one).toEqual({ key: 'step.unmap', params: { pid: 'A', n: 1 } });
    expect(strings.en['step.unmap.one']).toContain('1 private copy freed');
    const two = unmapStep('map A private, A:W:1, A:W:2, unmap A');
    expect(two.params).toEqual({ pid: 'A', n: 2 });
  });
  it('Fix6: “read() twice versus touching a mapped page twice” touches it twice', () => {
    const p = PRESETS.find((x) => x.id === 'read-vs-mmap')!;
    expect(p.input.ops.filter((o) => formatOps([o]) === 'B:R:0')).toHaveLength(2);
    expect(p.input.ops.filter((o) => formatOps([o]) === 'read A 0')).toHaveLength(2);
  });
});

// Fix16 L-U16-V-01: B's private copy and A's page-cache write both read "version 2"
describe('every write gets its own version', () => {
  it('a private copy and a later shared write never share a version number', () => {
    const t = run('map A shared, map B private, B:W:0, A:W:0, B:R:0, A:R:0');
    const last = t.at(-1)!.state;
    const versions = last.frames
      .filter((f) => f.kind !== 'free' && f.page === 0)
      .map((f) => f.version);
    expect(versions.length).toBe(2);
    expect(new Set(versions).size).toBe(2);
    const seen = t
      .filter((x) => x.state.op?.kind === 'access' && !x.state.op.write)
      .map((x) => x.state.seen);
    expect(seen.at(-1)).not.toBe(seen.at(-2));
  });
});

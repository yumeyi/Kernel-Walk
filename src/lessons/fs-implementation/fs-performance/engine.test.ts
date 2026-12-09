import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  HOT_BLOCKS,
  LIMITS,
  WORKLOADS,
  normalize,
  simulate,
  summary,
  workload,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import convEn from './conventions.en.mdx?raw';
import convZh from './conventions.zh-TW.mdx?raw';

const base: Input = { workload: 'scan', cache: 8, readAhead: 0, freeBehind: false, write: 'sync' };

describe('file-system caching', () => {
  it('a plain sequential scan misses every block', () => {
    const s = summary(base);
    expect(s.misses).toBe(24);
    expect(s.hits).toBe(0);
    expect(s.time).toBe(240);
  });
  it('read-ahead turns most of the scan into hits and cuts waiting time without extra disk reads', () => {
    const plain = summary(base);
    const ra = summary({ ...base, readAhead: 4 });
    expect(ra.time).toBeLessThan(plain.time / 2);
    expect(ra.diskReads).toBeGreaterThanOrEqual(plain.diskReads); // prefetch is not free for the disk
    expect(ra.hits).toBeGreaterThan(10);
  });
  it('free-behind keeps hot blocks cached during a big scan', () => {
    const hot: Input = {
      workload: 'hotscan',
      cache: 4,
      readAhead: 0,
      freeBehind: false,
      write: 'sync',
    };
    expect(summary({ ...hot, freeBehind: true }).hits).toBeGreaterThan(summary(hot).hits);
    // With free-behind, the hot blocks miss only on their first touch; free-behind never drops them.
    const t = simulate({ ...hot, freeBehind: true });
    const hotMisses = t.filter(
      (x) =>
        x.narration.key.startsWith('step.miss') &&
        (HOT_BLOCKS as readonly number[]).includes(x.narration.params?.block as number),
    );
    expect(hotMisses).toHaveLength(3);
    for (const x of t)
      if (x.narration.key === 'step.freebehind')
        expect(HOT_BLOCKS as readonly number[]).not.toContain(x.narration.params?.block);
  });
  it('write-back coalesces rewrites into fewer disk writes and less waiting', () => {
    const rw: Input = {
      workload: 'rewrite',
      cache: 8,
      readAhead: 0,
      freeBehind: false,
      write: 'sync',
    };
    const sync = summary(rw);
    const wb = summary({ ...rw, write: 'async' });
    expect(sync.diskWrites).toBe(12);
    expect(wb.diskWrites).toBe(6);
    expect(wb.time).toBeLessThan(sync.time);
  });
  it('dirty blocks evicted from a small cache are written back, never lost', () => {
    const tiny: Input = {
      workload: 'rewrite',
      cache: 2,
      readAhead: 0,
      freeBehind: false,
      write: 'async',
    };
    const final = simulate(tiny).at(-1)!.state;
    expect(final.cache.every((x) => !x.dirty)).toBe(true);
    expect(final.diskWrites).toBeGreaterThanOrEqual(6);
  });
  it('never exceeds the cache capacity and normalizes extreme input', () => {
    for (const w of WORKLOADS)
      for (const cache of [2, 5, 16])
        for (const ra of [0, 3, 8])
          for (const write of ['sync', 'async'] as const) {
            const t = simulate({
              workload: w,
              cache,
              readAhead: ra,
              freeBehind: ra % 2 === 1,
              write,
            });
            for (const step of t) expect(step.state.cache.length).toBeLessThanOrEqual(cache);
            expect(t.at(-1)!.state.time).toBeGreaterThanOrEqual(0);
          }
    expect(normalize({ ...base, cache: 999, readAhead: -3 })).toMatchObject({
      cache: LIMITS.maxCache,
      readAhead: 0,
    });
    expect(workload('hotscan').length).toBe(48);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('a read miss that evicts a dirty block waits for its write-back and says so', () => {
    const t = simulate({ ...base, workload: 'rewrite', cache: 4, write: 'async' });
    const i = t.findIndex((st) => st.narration.key === 'step.missEvictDirty');
    expect(i).toBeGreaterThan(0);
    const [a, b] = [t[i - 1]!.state, t[i]!.state];
    expect(b.diskWrites - a.diskWrites).toBe(1);
    expect(b.time - a.time).toBe(20);
    for (const st of t)
      if (st.narration.key === 'step.missEvict')
        expect(st.state.diskWrites).toBe(t[t.indexOf(st) - 1]!.state.diskWrites);
  });
  it('the final step highlights flush_dirty() only when something is dirty', () => {
    for (const p of PRESETS) {
      const end = simulate(p.input).at(-1)!;
      expect(end.marks, p.id).toEqual(end.narration.key === 'step.flush' ? ['flush'] : []);
    }
    expect(strings.en['step.flush']).not.toContain('block(s) are');
  });
});

describe('Fix4 fs-performance: cachesim.c matches the engine (M-fs-implementation-22)', () => {
  const lines = code.code.split('\n');
  const at = (m: string) => code.marks[m]![0]!;

  it('sequential detection is per file and free-behind runs before the slot is allocated', () => {
    expect(code.code).toContain('f->last_read');
    expect(code.code).not.toMatch(/static long last_read/);
    expect(at('freebehind-miss')).toBeLessThan(at('read'));
    expect(lines[at('freebehind-miss') - 1]).toContain('cache_drop(prev)');
  });

  it('a free-behind just before a miss lights the before-read line', () => {
    const hot = PRESETS.find((p) => p.id === 'hot-scan')!.input;
    const t = simulate(hot);
    let n = 0;
    t.forEach((x, i) => {
      if (x.narration.key !== 'step.freebehind') return;
      const next = t[i + 1];
      const beforeMiss =
        next !== undefined && next.marks?.includes('read') && next.state.at === x.state.at;
      expect(x.marks).toEqual([beforeMiss ? 'freebehind-miss' : 'freebehind']);
      if (beforeMiss) n++;
    });
    expect(n).toBeGreaterThan(0);
  });
});

describe('Fix4 fs-performance: read-ahead evictions are narrated (M-fs-implementation-21, D3)', () => {
  it('keeps the shared-LRU behaviour: a big window pushes out hot blocks (D3)', () => {
    // Fix16 M-U23-01: a scan no longer evicts its own window (it was 54 reads at window 8)
    expect(summary({ ...base, readAhead: 8 }).diskReads).toBe(24);
    expect(summary({ ...base, readAhead: 4 }).diskReads).toBe(24);
    // hot blocks share the LRU list with prefetched ones: a bigger window is slower
    const hot = { ...base, workload: 'hotscan' as const };
    expect(summary({ ...hot, readAhead: 2 }).diskReads).toBe(27);
    expect(summary({ ...hot, readAhead: 4 }).diskReads).toBe(64);
    expect(summary({ ...hot, readAhead: 4 }).time).toBeGreaterThan(
      summary({ ...hot, readAhead: 2 }).time,
    );
  });

  it('a read-ahead step names the blocks it evicts; a miss names an unread prefetched victim', () => {
    const t = simulate({ ...base, workload: 'hotscan', readAhead: 4 });
    const evict = t.filter((x) => x.narration.key === 'step.readaheadEvict');
    expect(evict.length).toBeGreaterThan(0);
    // block lists are array params (joined per locale, phase 4 punctuation)
    for (const x of evict) expect(x.narration.params!.evicted).not.toEqual([]);
    // the hot blocks pushed out come back and evict prefetched blocks not read yet (Fix16 S-U23-V-01)
    expect(t.some((x) => x.narration.key === 'step.missEvictPrefetched')).toBe(true);
    for (const x of t)
      if (x.narration.key === 'step.readahead') {
        const i = t.indexOf(x);
        expect(x.state.cache.length - t[i - 1]!.state.cache.length).toBe(
          Number(x.narration.params!.n),
        );
      }
  });

  it('read-ahead never evicts a prefetched block not read yet (Fix16: step.readaheadThrash removed)', () => {
    // every setting: thrashing shows on a miss (step.missEvictPrefetched), never on read-ahead
    for (const w of WORKLOADS)
      for (let cache = LIMITS.minCache; cache <= LIMITS.maxCache; cache++)
        for (let readAhead = 1; readAhead <= LIMITS.maxReadAhead; readAhead++)
          for (const freeBehind of [false, true])
            for (const write of ['sync', 'async'] as const) {
              const t = simulate({ workload: w, cache, readAhead, freeBehind, write });
              t.forEach((x, i) => {
                if (!x.marks?.includes('readahead') || i === 0) return;
                const prev = t[i - 1]!.state.cache;
                const evicted = (x.narration.params?.evicted ?? []) as number[];
                for (const b of evicted)
                  expect(
                    prev.find((y) => y.block === b)?.pre,
                    `${w} c${cache} r${readAhead}`,
                  ).not.toBe(true);
              });
            }
  });

  it('conventions document read-ahead thrashing and the 20-unit dirty-victim miss (L-fs-implementation-35)', () => {
    expect(convEn).toContain('read-ahead thrashing');
    expect(convEn).toContain('waits 20 units');
    expect(convZh).toContain('<Term id="readahead-thrashing"');
    expect(convZh).toContain('等待 20 單位');
  });
});

describe('Fix14 L-fs-performance-01: free-behind runs before read-ahead on a hit too (D3)', () => {
  it('turning free-behind on no longer slows a plain scan (cache 8, window 8)', () => {
    const on = summary({ ...base, readAhead: 8, freeBehind: true });
    const off = summary({ ...base, readAhead: 8, freeBehind: false });
    expect(on.time).toBeLessThanOrEqual(off.time);
    expect(on.time).toBe(42);
    // Fix16 M-U23-01: without the self-evicting window, free-behind is not needed here (was 60)
    expect(off.time).toBe(42);
  });

  it('on every step, a free-behind precedes the read-ahead of the same access', () => {
    for (const workload of ['scan', 'hotscan'] as const)
      for (const readAhead of [2, 4, 8]) {
        const t = simulate({ ...base, workload, cache: 8, readAhead, freeBehind: true });
        t.forEach((x, i) => {
          if (!x.marks?.includes('readahead')) return;
          const later = t.slice(i + 1).filter((y) => y.state.at === x.state.at);
          expect(later.some((y) => y.narration.key === 'step.freebehind')).toBe(false);
        });
      }
  });

  it('the code panel drops the consumed block before the read-ahead loop', () => {
    expect(code.marks['freebehind']![0]!).toBeLessThan(code.marks['readahead']![0]!);
  });

  it('presets keep their numbers (240, 42, 291/480, 121, 13)', () => {
    const t = (id: string, fb?: boolean) => {
      const p = PRESETS.find((x) => x.id === id)!.input;
      return summary(fb === undefined ? p : { ...p, freeBehind: fb }).time;
    };
    expect([t('scan-plain'), t('scan-ra'), t('hot-scan'), t('hot-scan', false)]).toEqual([
      240, 42, 291, 480,
    ]);
    expect([t('rewrite-sync'), t('rewrite-async')]).toEqual([121, 13]);
  });
});

describe('Fix16 fs-performance findings', () => {
  it('M-U23-01: read-ahead never evicts a block it fetches in the same step', () => {
    for (const workload of WORKLOADS)
      for (let cache = 2; cache <= 16; cache++)
        for (let readAhead = 0; readAhead <= 8; readAhead++)
          for (const freeBehind of [false, true]) {
            const t = simulate({ workload, cache, readAhead, freeBehind, write: 'sync' });
            for (const st of t) {
              const p = st.narration.params as { list?: number[]; evicted?: number[] };
              if (!p.evicted) continue;
              const id = `${workload} c${cache} ra${readAhead} fb${freeBehind}`;
              for (const b of p.evicted) {
                expect(p.list, id).not.toContain(b);
                expect(
                  st.state.cache.map((x) => x.block),
                  id,
                ).not.toContain(b);
              }
            }
          }
  });

  it('M-U23-01: a scan with a large window reads each block once; preset totals stay', () => {
    const x = simulate({ ...base, cache: 8, readAhead: 7 }).at(-1)!.state;
    expect(x.diskReads).toBe(24);
    const totals = PRESETS.map((p) => {
      const s = simulate(p.input).at(-1)!.state;
      return [p.id, s.time, s.diskReads, s.diskWrites, s.hits];
    });
    expect(totals).toEqual([
      ['scan-plain', 240, 24, 0, 0],
      ['scan-ra', 42, 24, 0, 22],
      ['hot-scan', 291, 27, 0, 21],
      ['rewrite-sync', 121, 0, 12, 1],
      ['rewrite-async', 13, 0, 6, 1],
    ]);
    expect(convEn).toContain('Read-ahead never evicts the block just read');
    expect(convZh).toContain('預讀不會逐出剛讀的區塊');
    expect(code.code).toContain('never one of blocks from..to');
  });

  it('S-U23-V-01: a miss that evicts an unread prefetched block says the read-ahead was wasted', () => {
    const t = simulate({
      workload: 'hotscan',
      cache: 3,
      readAhead: 2,
      freeBehind: false,
      write: 'sync',
    });
    const st = t.find((x) => x.narration.key === 'step.missEvictPrefetched');
    expect(st).toBeDefined();
  });
});

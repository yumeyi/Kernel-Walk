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
  it('keeps the shared-LRU behaviour: scan, cache 8, window 8 reads 54 blocks', () => {
    expect(summary({ ...base, readAhead: 8 }).diskReads).toBe(54);
    expect(summary({ ...base, readAhead: 4 }).diskReads).toBe(24);
  });

  it('a read-ahead step names the blocks it evicts, and flags unused prefetched ones', () => {
    const t = simulate({ ...base, readAhead: 8 });
    const thrash = t.filter((x) => x.narration.key === 'step.readaheadThrash');
    expect(thrash.length).toBeGreaterThan(0);
    for (const x of thrash) expect(x.narration.params!.unused).not.toEqual([]);
    // block 4 is evicted unused when block 10 is prefetched (audit trace)
    // block lists are array params (joined per locale, phase 4 punctuation)
    expect(thrash.some((x) => (x.narration.params!.unused as number[]).includes(4))).toBe(true);
    for (const x of t)
      if (x.narration.key === 'step.readahead') {
        const i = t.indexOf(x);
        expect(x.state.cache.length - t[i - 1]!.state.cache.length).toBe(
          Number(x.narration.params!.n),
        );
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
    expect(off.time).toBe(60);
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

import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import { createRng } from '@/engine/rng';
import { code } from './code';
import {
  COST,
  LIMITS,
  compare,
  formatRefs,
  metrics,
  normalize,
  parseRefs,
  parseRefsDetailed,
  simulate,
  type BufferInput,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.input;
const m = (i: BufferInput) => metrics(simulate(i));

describe('page buffering and prepaging', () => {
  it('write-heavy loop: plain waits for 8 write-backs, the pool hides them', () => {
    const base = preset('writes');
    const plain = m({ ...base, mode: 'plain' });
    const pool = m(base);
    expect(plain.syncWrites).toBe(8);
    expect(plain.wait).toBe(12 * COST.read + 8 * COST.write);
    expect(pool.syncWrites).toBe(0);
    expect(pool.wait).toBe(12 * COST.read);
    expect(pool.hardFaults).toBe(plain.hardFaults);
  });

  it('soft faults: the pool rescues pages without disk I/O and without more waiting', () => {
    const base = preset('rescue');
    const pool = m(base);
    const plain = m({ ...base, mode: 'plain' });
    expect(pool.softFaults).toBe(10);
    expect(pool.hardFaults).toBe(plain.hardFaults);
    expect(pool.reads).toBe(plain.reads);
    expect(pool.wait).toBe(plain.wait);
  });

  it('with no prepaging the pool never changes the number of hard faults (it is LRU either way)', () => {
    const rng = createRng(3);
    for (let n = 0; n < 200; n++) {
      const refs = Array.from({ length: 30 }, () => ({
        page: rng.int(0, 9),
        write: rng.next() < 0.4,
      }));
      const frames = rng.int(2, 8);
      const pool = rng.int(0, frames - 1);
      const input = { frames, pool, prefetch: 0, refs };
      const a = m({ ...input, mode: 'plain' });
      const b = m({ ...input, mode: 'pool' });
      expect(b.hardFaults, JSON.stringify(input)).toBe(a.hardFaults);
      expect(b.syncWrites).toBeLessThanOrEqual(a.syncWrites);
      expect(b.reads).toBe(a.reads);
    }
  });

  it('prepaging pays off on a sequential scan, best together with the pool', () => {
    const base = preset('sequential');
    const none = m({ ...base, prefetch: 0 });
    const ahead = m(base);
    expect(none.hardFaults).toBe(12);
    expect(ahead.hardFaults).toBe(4);
    expect(ahead.prefetchUsed).toBe(8);
    expect(ahead.prefetchWasted).toBe(0);
    expect(ahead.prefetchPending).toBe(1);
    expect(ahead.wait).toBe(4 * COST.read + 9 * COST.extra);
    expect(ahead.wait).toBeLessThan(none.wait);
    // Without the pool, read-ahead finds no free frame once memory is full and helps much less.
    expect(m({ ...base, mode: 'plain' }).wait).toBeGreaterThan(ahead.wait);
  });

  it('prepaging is wasted on random access: more I/O, more waiting, nothing used', () => {
    const base = preset('random');
    const none = m({ ...base, prefetch: 0 });
    const ahead = m(base);
    expect(ahead.prefetchUsed).toBe(0);
    expect(ahead.prefetchWasted + ahead.prefetchPending).toBe(ahead.reads - ahead.hardFaults);
    expect(ahead.reads).toBeGreaterThan(none.reads);
    expect(ahead.wait).toBeGreaterThan(none.wait);
  });

  it('bookkeeping: hits + soft + hard = references, no page is held twice, counts never decrease', () => {
    const rng = createRng(8);
    for (let n = 0; n < 150; n++) {
      const input: BufferInput = {
        mode: rng.next() < 0.5 ? 'pool' : 'plain',
        frames: rng.int(2, 8),
        pool: rng.int(0, 7),
        prefetch: rng.int(0, 4),
        refs: Array.from({ length: 25 }, () => ({ page: rng.int(0, 12), write: rng.next() < 0.3 })),
      };
      const t = simulate(input);
      let prev = t[0]!.state;
      for (const step of t) {
        const pages = step.state.frames.flatMap((f) => (f.state === 'empty' ? [] : [f.page]));
        expect(new Set(pages).size, JSON.stringify(input)).toBe(pages.length);
        expect(step.state.reads).toBeGreaterThanOrEqual(prev.reads);
        expect(step.state.wait).toBeGreaterThanOrEqual(prev.wait);
        expect(step.state.frames).toHaveLength(normalize(input).frames);
        prev = step.state;
      }
      const hits = t.filter((s) => s.state.kind === 'hit').length;
      const last = t.at(-1)!.state;
      expect(hits + last.softFaults + last.hardFaults).toBe(normalize(input).refs.length);
      expect(last.prefetchUsed + last.prefetchWasted).toBeLessThanOrEqual(last.reads);
    }
  });

  it('prefetch accounting: used + wasted + pending equals the prefetched reads, also with the pool on', () => {
    const rng = createRng(12);
    for (let n = 0; n < 200; n++) {
      const input: BufferInput = {
        mode: 'pool',
        frames: rng.int(2, 8),
        pool: rng.int(0, 7),
        prefetch: rng.int(1, 4),
        refs: Array.from({ length: 30 }, () => ({ page: rng.int(0, 15), write: rng.next() < 0.3 })),
      };
      const t = simulate(input);
      const x = metrics(t);
      const hard = t.filter((s) => s.state.kind === 'fault').length;
      const prefetched = t.filter(
        (s) => s.state.kind === 'prefetch' && s.narration.key !== 'step.prefetchStop',
      ).length;
      expect(x.hardFaults).toBe(hard);
      expect(x.prefetchUsed + x.prefetchWasted + x.prefetchPending, JSON.stringify(input)).toBe(
        prefetched,
      );
      expect(x.reads).toBe(hard + prefetched);
    }
    // A scan with the pool and read-ahead: the pages the daemon frees early are rescued, hence used.
    const scan = m({
      mode: 'pool',
      frames: 4,
      pool: 3,
      prefetch: 3,
      refs: parseRefs('0 1 2 3 4 5 6 7'),
    });
    expect(scan.prefetchWasted).toBe(0);
    expect(scan.prefetchUsed).toBeGreaterThan(0);
  });

  it('read-ahead never evicts a resident page', () => {
    for (const step of simulate({
      mode: 'plain',
      frames: 3,
      pool: 0,
      prefetch: 4,
      refs: parseRefs('0 1 2 3 4 5'),
    })) {
      if (step.state.kind === 'prefetch')
        expect(['step.prefetch', 'step.prefetchStop']).toContain(step.narration.key);
    }
    const t = simulate({
      mode: 'plain',
      frames: 3,
      pool: 0,
      prefetch: 4,
      refs: parseRefs('0w 9w 20'),
    });
    // No victim is ever chosen for a prefetched page: allocVictim steps only follow demanded reads.
    const keys = t.map((s) => s.narration.key);
    keys.forEach((k, i) => {
      if (k === 'step.allocVictim') expect(['step.fault', 'step.syncWrite']).toContain(keys[i - 1]);
    });
  });

  it('cost identity: wait = reads·R (demanded) + prefetched·S + syncWrites·W; plain mode has no soft faults', () => {
    const rng = createRng(14);
    for (let n = 0; n < 150; n++) {
      const input: BufferInput = {
        mode: rng.next() < 0.5 ? 'pool' : 'plain',
        frames: rng.int(2, 8),
        pool: rng.int(0, 7),
        prefetch: rng.int(0, 4),
        refs: Array.from({ length: 30 }, () => ({ page: rng.int(0, 12), write: rng.next() < 0.4 })),
      };
      const t = simulate(input);
      const x = metrics(t);
      const prefetched = t.filter(
        (s) => s.state.kind === 'prefetch' && s.narration.key !== 'step.prefetchStop',
      ).length;
      expect(x.wait).toBe(
        x.hardFaults * COST.read + prefetched * COST.extra + x.syncWrites * COST.write,
      );
      expect(x.syncWrites).toBeLessThanOrEqual(x.writes);
      if (input.mode === 'plain') expect(x.softFaults).toBe(0);
    }
  });

  it('with no prepaging, hard faults equal those of an independent LRU over the same frames', () => {
    const rng = createRng(77);
    for (let n = 0; n < 200; n++) {
      const frames = rng.int(2, 8);
      const pages = Array.from({ length: 40 }, () => rng.int(0, 11));
      // independent LRU oracle
      const lru: number[] = [];
      let faults = 0;
      for (const p of pages) {
        const i = lru.indexOf(p);
        if (i >= 0) lru.splice(i, 1);
        else {
          faults++;
          if (lru.length >= frames) lru.shift();
        }
        lru.push(p);
      }
      const refs = pages.map((page) => ({ page, write: false }));
      for (const mode of ['plain', 'pool'] as const)
        expect(
          m({ mode, frames, pool: rng.int(0, frames - 1), prefetch: 0, refs }).hardFaults,
        ).toBe(faults);
    }
  });

  it('snapshots are deeply frozen', () => {
    for (const step of simulate(preset('writes'))) {
      expect(Object.isFrozen(step.state)).toBe(true);
      expect(Object.isFrozen(step.state.frames)).toBe(true);
      for (const f of step.state.frames) expect(Object.isFrozen(f)).toBe(true);
    }
  });

  it('compare() returns the four configurations', () => {
    const rows = compare(preset('writes'));
    expect(rows.map((r) => r.id)).toEqual(['plain', 'pool', 'prefetch', 'both']);
    expect(rows[0]!.metrics.wait).toBe(200);
    expect(rows[1]!.metrics.wait).toBe(120);
    expect(rows[2]!.input.prefetch).toBeGreaterThan(0);
    expect(rows[3]!.input.mode).toBe('pool');
  });

  it('normalizes input and never throws at the limits', () => {
    const n = normalize({
      mode: 'pool',
      frames: 99,
      pool: 99,
      prefetch: 99,
      refs: Array.from({ length: 80 }, () => ({ page: 1e9, write: true })),
    });
    expect(n.frames).toBe(LIMITS.maxFrames);
    expect(n.pool).toBe(LIMITS.maxFrames - 1);
    expect(n.prefetch).toBe(LIMITS.maxPrefetch);
    expect(n.refs).toHaveLength(LIMITS.maxRefs);
    expect(() => simulate(n)).not.toThrow();
    expect(() => simulate(undefined as never)).not.toThrow();
    expect(() =>
      simulate({ mode: 'pool', frames: 2, pool: 1, prefetch: 4, refs: parseRefs('99 99w 0') }),
    ).not.toThrow();
    expect(formatRefs(parseRefs('1 2w x 3'))).toBe('1 2w 3');
    expect(parseRefsDetailed(' 1 x -3 150 99w ')).toEqual({
      refs: [
        { page: 1, write: false },
        { page: 99, write: true },
      ],
      rejected: ['x', '-3', '150'],
    });
  });

  it('every preset in both modes emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const mode of ['plain', 'pool'] as const)
        for (const step of simulate({ ...p.input, mode })) {
          expect(keys.has(step.narration.key), step.narration.key).toBe(true);
          for (const mk of step.marks ?? []) expect(code.marks[mk], `${p.id}:${mk}`).toBeDefined();
        }
  });
  it('an empty reference string is a single step', () => {
    for (const mode of ['plain', 'pool'] as const) {
      const t = simulate({ ...PRESETS[0]!.input, mode, refs: [] });
      expect(t.map((st) => st.narration.key)).toEqual(['step.empty']);
    }
  });
});

describe('page-buffering lesson text', () => {
  it('defines the soft fault right after the rescued frame, not after the simplification note', () => {
    // Regression: "This is a soft fault" once followed the write-back simplification.
    expect(contentEn).toContain('the OS takes the frame back. This is a **soft fault**');
    expect(contentZh).toContain(
      '作業系統就把 frame 拿回來。這叫做 <strong><Term id="soft-page-fault" first /></strong>',
    );
  });

  // L-virtual-memory-07: a pool target of 0 still promised a daemon that keeps 0 frames free
  it('a pool target of 0 is narrated as plain demand paging', () => {
    for (const p of PRESETS) {
      expect(simulate({ ...p.input, mode: 'pool', pool: 0 })[0]!.narration.key).toBe(
        'step.startPoolNone',
      );
      expect(simulate({ ...p.input, mode: 'pool', pool: 2 })[0]!.narration.key).toBe(
        'step.startPool',
      );
    }
  });

  // Fix16 M-U15-02, S-U15-V-01
  it('read-ahead takes its frame in its own step and says why it stops short', () => {
    const preset = PRESETS.find((p) => p.id === 'sequential')!;
    for (const mode of ['plain', 'pool'] as const) {
      const t = simulate({ ...preset.input, mode });
      for (let i = 1; i < t.length; i++)
        if (t[i]!.state.kind === 'prefetch')
          expect(t[i - 1]!.marks, `${mode} ${i}`).not.toContain('alloc-free');
    }
    const pool = simulate({ ...preset.input, mode: 'pool' });
    const stop = pool.find((s) => s.narration.key === 'step.prefetchStop')!;
    expect(stop.state.frame).toBeNull();
    expect(stop.marks).toEqual(['prefetch']);
  });
});

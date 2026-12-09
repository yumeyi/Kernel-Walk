import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryPanel } from '@/app/system/MemoryPanel';
import { I18nProvider } from '@/i18n/I18nProvider';
import { translate } from '@/i18n/locales';
import { copyCacheMisses } from './counting';
import { diffStates } from './diff';
import { buildSystemTrace, type SystemTrace } from './engine';
import { tidyFullWidth } from './notes';
import { SCENARIOS } from './scenarios';
import { strings, type StringKey } from './strings';

// Fix16 regression tests for System in Motion (C10, L-U28-01…03, L-U28-V-01, S-U28-04).

afterEach(cleanup);

const CORES = [1, 2] as const;
function* all(): Generator<{ name: string; trace: SystemTrace }> {
  for (const sc of SCENARIOS)
    for (const v of sc.variants)
      for (const cores of CORES)
        yield {
          name: `${sc.id}:${v}:${cores}`,
          trace: buildSystemTrace(sc, { cores, variant: v }),
        };
}

const added = <T>(
  before: readonly (readonly T[])[],
  after: readonly (readonly T[])[],
  key: (x: T) => string,
) =>
  after.reduce((n, list, i) => {
    const had = new Set((before[i] ?? []).map(key));
    return n + list.filter((x) => !had.has(key(x))).length;
  }, 0);

describe('C10: every scenario counts the same event the same way (see counting.ts)', () => {
  it('every TLB fill has a miss of its own: a fault uses up its miss, so the retry counts another', () => {
    // misses counted so far − entries filled − page faults (each fault's walk found nothing to fill)
    const bad: string[] = [];
    for (const { name, trace } of all()) {
      let spare = 0;
      trace.forEach((s, i) => {
        if (i === 0) return;
        const prev = trace[i - 1]!.state;
        spare +=
          s.state.counters.tlbMiss -
          prev.counters.tlbMiss -
          (s.state.counters.exception - prev.counters.exception) -
          added(prev.tlb, s.state.tlb, (e) => `${e.vpn}#${e.pcid}`);
        if (spare < 0) bad.push(`${name}:${s.narration.key}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('every cache line brought in has been counted as a miss', () => {
    const bad: string[] = [];
    for (const { name, trace } of all()) {
      let spare = 0;
      trace.forEach((s, i) => {
        if (i === 0) return;
        const prev = trace[i - 1]!.state;
        spare +=
          s.state.counters.cacheMiss -
          prev.counters.cacheMiss -
          added(prev.cache, s.state.cache, (l) => l.addr);
        if (spare < 0) bad.push(`${name}:${s.narration.key}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it('a CPU copy of a line or more counts 2·⌈N/64⌉ cache misses (source and destination)', () => {
    const bad: string[] = [];
    let copies = 0;
    for (const { name, trace } of all())
      trace.forEach((s, i) => {
        if (i === 0) return;
        const prev = trace[i - 1]!.state.counters;
        const bytes = s.state.counters.copyBytes - prev.copyBytes;
        if (bytes < 64) return;
        copies++;
        const misses = s.state.counters.cacheMiss - prev.cacheMiss;
        if (misses < copyCacheMisses(bytes)) bad.push(`${name}:${s.narration.key} ${bytes} B`);
      });
    expect(copies).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });

  it('L-U28-02, L-U28-V-01: the packet copy and the fault retries are counted', () => {
    for (const cores of CORES) {
      const np = buildSystemTrace(
        SCENARIOS.find((s) => s.id === 'network-packet')!,
        {
          cores,
          variant: SCENARIOS.find((s) => s.id === 'network-packet')!.variants[0]!,
        },
      );
      const i = np.findIndex((s) => s.narration.key === 'np.copy');
      expect(np[i]!.state.counters.cacheMiss - np[i - 1]!.state.counters.cacheMiss).toBe(46);
      const rpSc = SCENARIOS.find((s) => s.id === 'run-program')!;
      for (const v of rpSc.variants) {
        const rp = buildSystemTrace(rpSc, { cores, variant: v });
        if (!rp.some((s) => s.narration.key === 'rp.map')) continue;
        const end = rp.at(-1)!.state.counters;
        // two page faults, each with the failed walk and the retry's walk
        expect(end.exception).toBe(2);
        expect(end.tlbMiss).toBe(4);
      }
    }
  });
});

describe('S-U28-04: a step whose counters move lists something under Changes', () => {
  it('no step changes a counter while Changes is empty', () => {
    const bad: string[] = [];
    for (const { name, trace } of all())
      trace.forEach((s, i) => {
        if (i === 0) return;
        const prev = trace[i - 1]!.state;
        const moved = JSON.stringify(prev.counters) !== JSON.stringify(s.state.counters);
        if (moved && diffStates(prev, s.state).length === 0) bad.push(`${name}:${s.narration.key}`);
      });
    expect(bad).toEqual([]);
    const ma = SCENARIOS.find((s) => s.id === 'memory-access')!;
    const t = buildSystemTrace(ma, { cores: 1, variant: 'tlbMiss' });
    const k = t.findIndex((s) => s.narration.key === 'mem.tlbMiss');
    expect(diffStates(t[k - 1]!.state, t[k]!.state)).toContainEqual({
      comp: 'counters',
      field: 'counter',
      counter: 'tlbMiss',
      from: { raw: '0' },
      to: { raw: '1' },
    });
  });
});

describe('L-U28-01: code highlights match the step', () => {
  it('boot lights systemd’s epoll_wait() only on the step where P1 waits in it', () => {
    const boot = SCENARIOS.find((s) => s.id === 'boot')!;
    for (const cores of CORES) {
      const t = buildSystemTrace(boot, { cores, variant: boot.variants[0]! });
      let lit = 0;
      for (const s of t)
        for (const refs of s.state.code)
          for (const r of refs ?? [])
            if (r.listing === 'initC' && r.marks.includes('wait')) {
              lit++;
              expect(s.state.procs.p1.status, s.narration.key).toBe('waiting');
            }
      expect(lit).toBeGreaterThan(0);
    }
  });
  it('the futex trap step narrates the queueing its RIP and stack already show', () => {
    for (const locale of ['en', 'zh-TW'] as const) {
      const trap = translate(strings[locale], 'lc.futex.trap' as StringKey);
      const sleep = translate(strings[locale], 'lc.futex.sleep' as StringKey);
      expect(trap).toContain('futex_wait_queue()');
      expect(sleep).not.toContain('futex_wait_queue');
      expect(sleep).toContain('schedule()');
    }
  });
});

describe('L-U28-03: zh memory panel headings have no stray spaces', () => {
  it('tidyFullWidth drops a space between two Chinese characters', () => {
    expect(tidyFullWidth('P2 · 編輯器 的位址空間', 'zh-TW')).toBe('P2 · 編輯器的位址空間');
    expect(tidyFullWidth('P2 · 編輯器 的位址空間', 'en')).toBe('P2 · 編輯器 的位址空間');
  });
  it('every step of every scenario renders without 「） 的」 or 「字 字」', () => {
    const t = (key: StringKey, params?: Record<string, string | number>) =>
      translate(strings['zh-TW'], key, params);
    const bad = new Set<string>();
    for (const { name, trace } of all())
      trace.forEach((s, i) => {
        const { container } = render(
          createElement(
            I18nProvider,
            { locale: 'zh-TW', children: null },
            createElement(MemoryPanel, { state: s.state, prev: trace[i - 1]?.state, t }),
          ),
        );
        for (const el of container.querySelectorAll('h2, li')) {
          const text = el.textContent ?? '';
          if (/[）」] [一-鿿]|[一-鿿] [一-鿿]/.test(text)) bad.add(`${name}: ${text}`);
        }
        cleanup();
      });
    expect([...bad]).toEqual([]);
  });
});

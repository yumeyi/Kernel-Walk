import { describe, expect, it } from 'vitest';
import { translate } from '@/i18n/locales';
import { code } from './code';
import {
  LIMITS,
  MODELS,
  compareModels,
  extraNarration,
  formatBursts,
  layout,
  metrics,
  parseBursts,
  simulate,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (i: Input) => simulate(i).at(-1)!.state;
const preset = (id: string) => structuredClone(PRESETS.find((p) => p.id === id)!.input);
const withModel = (i: Input, model: Input['model']): Input => ({ ...i, model });

describe('threading models', () => {
  it('many-to-one: one blocking call stalls every thread, only one core is ever used', () => {
    const s = last(preset('blocking')); // 3 × (C3 I4 C3), 2 cores
    expect(s.time).toBe(30); // fully serialized: 10 ticks each
    expect(s.peak).toBe(1);
    expect(s.stall).toBe(20); // T1 and T2 wait while a core sits idle
    expect(metrics(s, 2).utilPct).toBe(Math.round((18 / 60) * 100));
  });
  it('one-to-one: the same workload overlaps I/O with computation on 2 cores', () => {
    const s = last(withModel(preset('blocking'), 'oneToOne'));
    expect(s.time).toBe(13);
    expect(s.peak).toBe(2);
    expect(s.stall).toBe(0);
  });
  it('many-to-many: a pool of 2 is held by blocked threads, so the third waits', () => {
    const s = last({ ...withModel(preset('blocking'), 'manyToMany'), pool: 2 });
    expect(s.time).toBe(20);
    expect(s.stall).toBe(4);
  });
  it('two-level: a bound thread is never held up by blocked pool threads', () => {
    const trace = simulate(preset('bound'));
    const end = trace.at(-1)!.state;
    expect(end.time).toBe(16);
    // T0 (bound) finishes at t = 5 although both pool threads are stuck in I/O.
    expect(trace.find((s) => s.state.threads[0]!.state === 'done')!.state.time).toBe(5);
    expect(layout(preset('bound')).groupSize).toEqual([1, 1]);
    expect(layout(preset('bound')).groupOf).toEqual([1, 0, 0]);
  });
  it('compute-only threads scale with cores under one-to-one but not many-to-one', () => {
    const input = preset('parallel');
    expect(last(input).time).toBe(6);
    expect(last(withModel(input, 'manyToOne')).time).toBe(24);
  });
  it('narration reports the stall in many-to-one and not in one-to-one', () => {
    const keys = (i: Input) => simulate(i).map((s) => s.narration.key);
    expect(keys(preset('blocking'))).toContain('tick.blockStall');
    expect(keys(withModel(preset('blocking'), 'oneToOne'))).not.toContain('tick.blockStall');
  });
  it('Fix10 L-threading-models-01: one computing thread is not “each on its own core”', () => {
    let ones = 0;
    for (const p of PRESETS)
      for (const model of MODELS)
        for (const s of simulate({ ...p.input, model })) {
          const ids = s.narration.params?.ids;
          if (s.narration.key === 'tick.run') expect((ids as unknown[]).length).toBeGreaterThan(1);
          if (s.narration.key === 'tick.runSingle') {
            expect((ids as unknown[]).length).toBe(1);
            ones++;
          }
        }
    expect(ones).toBeGreaterThan(0);
  });
  it('invariants hold for every preset and model', () => {
    for (const p of PRESETS)
      for (const model of MODELS) {
        const trace = simulate({ ...p.input, model });
        let prev = -1;
        for (const s of trace) {
          expect(s.state.time).toBeGreaterThanOrEqual(prev);
          prev = s.state.time;
          expect(s.state.busy).toBeLessThanOrEqual(s.state.time * p.input.cores);
          const onCore = s.state.cores.filter((c) => c !== null);
          expect(new Set(onCore).size).toBe(onCore.length);
          for (const th of s.state.threads)
            if (th.state === 'running') expect(s.state.cores).toContain(th.id);
          for (const k of s.state.klts)
            if (k.thread !== null) expect(s.state.threads[k.thread]!.klt).toBe(k.id);
        }
        const end = trace.at(-1)!.state;
        expect(end.finished).toBe(true);
        expect(end.threads.every((t) => t.state === 'done')).toBe(true);
        expect(metrics(end, p.input.cores).utilPct).toBeLessThanOrEqual(100);
      }
  });
  it('worst-case UI limits finish without throwing', () => {
    const burst = (i: number) => ({
      kind: i % 2 ? ('io' as const) : ('cpu' as const),
      len: LIMITS.burstLen,
    });
    const threads = Array.from({ length: LIMITS.threads }, () => ({
      bound: true,
      bursts: Array.from({ length: LIMITS.bursts }, (_, i) => burst(i)),
    }));
    for (const model of MODELS) {
      const trace = simulate({ model, cores: 1, pool: 1, threads });
      const end = trace.at(-1)!.state;
      expect(end.time).toBeLessThanOrEqual(LIMITS.maxTicks);
      expect(end.truncated).toBe(false);
    }
  });
  it('garbage input is clamped instead of throwing', () => {
    const trace = simulate({
      model: 'bogus' as never,
      cores: NaN,
      pool: -3,
      threads: [
        {
          bound: false,
          bursts: [
            { kind: 'cpu', len: 1e9 },
            { kind: 'io', len: NaN },
          ],
        },
        ...Array(20).fill({ bound: false, bursts: [] }),
      ],
    });
    expect(trace.at(-1)!.state.threads).toHaveLength(LIMITS.threads);
  });
  it('compareModels returns one row per model', () => {
    const rows = compareModels(preset('blocking'));
    expect(rows.map((r) => r.model)).toEqual([...MODELS]);
    expect(rows.find((r) => r.model === 'oneToOne')!.time).toBeLessThan(
      rows.find((r) => r.model === 'manyToOne')!.time,
    );
  });
  it('parseBursts accepts C/I tokens and rejects junk', () => {
    expect(parseBursts('C3 i4, c2')).toEqual([
      { kind: 'cpu', len: 3 },
      { kind: 'io', len: 4 },
      { kind: 'cpu', len: 2 },
    ]);
    expect(parseBursts('C3 C4')).toEqual([{ kind: 'cpu', len: 7 }]);
    expect(parseBursts('C99')).toEqual([{ kind: 'cpu', len: LIMITS.burstLen }]);
    expect(parseBursts('')).toBeNull();
    expect(parseBursts('X3')).toBeNull();
    expect(parseBursts('C0 I0')).toEqual([
      { kind: 'cpu', len: 1 },
      { kind: 'io', len: 1 },
    ]);
    expect(formatBursts(parseBursts('C3 I4 C3')!)).toBe('C3 I4 C3');
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const model of MODELS)
        for (const step of simulate({ ...p.input, model })) {
          expect(keys.has(step.narration.key), step.narration.key).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], m).toBeDefined();
        }
  });
  it('a one-tick I/O burst that starts and ends in the same tick is not narrated as a new block', () => {
    for (const model of MODELS) {
      const tr = simulate({
        model,
        cores: 2,
        pool: 2,
        threads: [
          { bursts: parseBursts('I1 C2')!, bound: false },
          { bursts: parseBursts('C2')!, bound: false },
        ],
      });
      for (const st of tr)
        if (/^tick\.block/.test(st.narration.key)) {
          const ids = String(st.narration.params?.blocked ?? '');
          for (const id of ids.match(/T(\d+)/g) ?? [])
            expect(st.state.threads[Number(id.slice(1))]!.state, `${model}@${st.state.time}`).toBe(
              'blocked',
            );
        }
      expect(tr[1]!.narration.key, model).not.toMatch(/^tick\.block/);
    }
  });
  it('an idle tick with threads waiting for a kernel thread says so, not that all are blocked (M-threads-01)', () => {
    for (const model of ['manyToOne', 'manyToMany', 'twoLevel'] as const) {
      const trace = simulate(withModel(preset('blocking'), model));
      for (const step of trace) {
        const waiting = step.state.tickStates?.some((st) => st === 'waiting');
        if (step.narration.key === 'tick.idle') expect(waiting).toBe(false);
      }
    }
    const m21 = simulate(preset('blocking')).map((s) => s.narration.key);
    expect(m21.some((k) => k.startsWith('tick.idleStuck'))).toBe(true);
  });
  it('a block step also reports threads that finished in the same tick, and lists blocked ids in order', () => {
    const tr = simulate({
      model: 'oneToOne',
      cores: 3,
      pool: 3,
      threads: [
        { bursts: parseBursts('C1')!, bound: false },
        { bursts: parseBursts('C1 I2 C1')!, bound: false },
        { bursts: parseBursts('C1 I2 C1')!, bound: false },
      ],
    });
    const block = tr.find((s) => /^tick\.block/.test(s.narration.key))!;
    expect(block.narration.params).toMatchObject({
      blocked: ['T1', 'T2'],
      alsoDone: ['T0'],
    });
    expect(strings.en['tick.alsoDone']).toContain('{ids}');
    for (const p of PRESETS)
      for (const model of MODELS)
        for (const st of simulate(withModel(p.input, model))) {
          const ids =
            String(st.narration.params?.blocked ?? '')
              .match(/\d+/g)
              ?.map(Number) ?? [];
          expect(ids).toEqual([...ids].sort((a, b) => a - b));
        }
  });

  // Fix16: the narration as the view shows it (main sentence and the appended ones).
  const shown = (s: ReturnType<typeof simulate>[number], locale: 'en' | 'zh-TW' = 'en') =>
    [
      translate(strings[locale], s.narration.key, s.narration.params),
      ...extraNarration(s.narration.params).map((x) => translate(strings[locale], x.key, x.params)),
    ].join(locale === 'en' ? ' ' : '');

  it('Fix16 L-U05-01: one stuck thread and one sleeping kernel thread are told in the singular', () => {
    const tr = simulate(preset('blocking')); // many-to-one: one kernel thread, K0
    const s = tr.find((x) => x.narration.key === 'tick.idleStuckOneK1')!;
    expect(tr.some((x) => x.narration.key === 'tick.idleStuckK1')).toBe(true);
    expect(shown(s)).toMatch(
      /T2 could compute, but the only kernel thread it can use, K0, is asleep/,
    );
    expect(shown(s, 'zh-TW')).not.toMatch(/它們/);
    // many-to-many with a pool of 2: both asleep, named
    for (const model of ['manyToMany', 'twoLevel'] as const)
      for (const p of PRESETS)
        for (const st of simulate(withModel(p.input, model)))
          if (st.narration.key.startsWith('tick.idleStuck')) {
            const asleep = st.state.klts.filter((k) => k.thread !== null).length;
            expect(st.narration.key.endsWith('K1'), model).toBe(asleep === 1);
          }
  });

  it('Fix16 L-U05-02: a dispatch step tells how many threads, and which already compute', () => {
    const tr = simulate(withModel(preset('parallel'), 'oneToOne'));
    expect(tr[1]!.narration.key).toBe('tick.dispatch');
    expect(tr[1]!.marks).toEqual(['dispatch', 'run']);
    expect(shown(tr[1]!)).toMatch(
      /free kernel threads pick up the waiting user threads T0, T1, T2, T3\. T0, T1, T2, T3 get a core in the same tick/,
    );
    // more kernel threads than cores: some wait for a core, and only the running get `run`
    for (const p of PRESETS)
      for (const model of MODELS)
        for (const st of simulate(withModel(p.input, model))) {
          if (!st.narration.key.startsWith('tick.dispatch')) continue;
          const ran = (st.narration.params?.dispRun as string[] | undefined) ?? [];
          expect(st.marks?.includes('run')).toBe(ran.length > 0);
          const ids = st.narration.params!.ids as string[];
          expect(st.narration.key).toBe(ids.length > 1 ? 'tick.dispatch' : 'tick.dispatchOne');
        }
    const two = simulate({ ...preset('parallel'), model: 'oneToOne', cores: 2 });
    expect(shown(two[1]!)).toMatch(/T2, T3 wait for a free core/);
  });

  it('Fix16 L-U05-03: a system call that returns in a block or done tick is told; a bound thread is not a cause', () => {
    const b = simulate(withModel(preset('blocking'), 'oneToOne'));
    const both = b.find(
      (s) => s.narration.key === 'tick.doneMany' && s.narration.params?.alsoWoke,
    )!;
    expect(both).toBeDefined();
    expect(both.marks).toContain('wake');
    expect(shown(both)).toMatch(/In the same tick the system call of T2 returned/);
    // two-level, T0 bound to K1: only T1 (and K0) leave T2 without a kernel thread
    const bound = simulate(preset('bound'));
    const st = bound.find((s) => s.narration.key.startsWith('tick.blockStall'))!;
    expect(st.narration.params).toMatchObject({ blocked: ['T1'], klts: ['K0'], ids: ['T2'] });
    expect(shown(st)).toMatch(
      /T0 also enters a blocking system call; its own kernel thread K1 sleeps/,
    );
    // every woken thread is told on its step, whatever the main event is
    for (const p of PRESETS)
      for (const model of MODELS) {
        const tr = simulate(withModel(p.input, model));
        tr.forEach((s, i) => {
          if (i === 0 || i === tr.length - 1) return;
          const prev = tr[i - 1]!.state.threads;
          const woke = s.state.threads.filter(
            (t) => prev[t.id]!.state === 'blocked' && t.state !== 'blocked' && t.state !== 'done',
          );
          for (const t of woke) expect(shown(s), `${p.id} ${model} #${i}`).toContain(`T${t.id}`);
        });
      }
  });

  it('the invalid-input message names the burst limit', () => {
    expect(strings.en['in.invalid']).toContain('{max}');
    expect(strings['zh-TW']['in.invalid']).toContain('{max}');
    expect(strings['zh-TW']['state.queued']).toContain('CPU 核心');
  });
});

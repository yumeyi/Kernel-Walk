import { describe, expect, it } from 'vitest';
import { code } from './code';
import { JOBS, LIMITS, MODES, normalize, run, simulate, summary, type Input } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { translate } from '@/i18n/locales';
import { unusedMarks } from '../../_testMarks';

const base = (mode: Input['mode'], quantum = 2): Input => ({ mode, jobs: JOBS, quantum });

describe('system evolution', () => {
  it('total CPU work is the same in every mode; busy time equals it', () => {
    const work = JOBS.flatMap((j) => j.bursts)
      .filter((b) => b.kind === 'cpu')
      .reduce((a, b) => a + b.len, 0);
    for (const m of MODES) expect(run(base(m)).at(-1)!.busy, m).toBe(work);
  });
  it('batch: jobs run strictly one after another; I/O time is wasted CPU time', () => {
    // A: 3+4+2 = 9, B: 2+3+3 = 8, C: 4+2+1 = 7 → 24 ticks, 15 of them CPU work (3+2+4 + 2+3+1... = 15)
    const s = summary(base('batch'));
    expect(s.makespan).toBe(24);
    expect(s.utilization).toBeCloseTo(15 / 24);
  });
  it('multiprogramming overlaps I/O with computation, so utilization and makespan improve', () => {
    const b = summary(base('batch'));
    const m = summary(base('multi'));
    expect(m.makespan).toBeLessThan(b.makespan);
    expect(m.utilization).toBeGreaterThan(b.utilization);
    expect(m.avgTurnaround).toBeLessThan(b.avgTurnaround);
  });
  it('time-sharing gives short interactive jobs a quicker first turn than multiprogramming', () => {
    const jobs = PRESETS[1]!.jobs;
    const m = summary({ mode: 'multi', jobs, quantum: 2 });
    const t = summary({ mode: 'timeshare', jobs, quantum: 2 });
    expect(t.avgResponse).toBeLessThan(m.avgResponse);
  });
  it('every job finishes, tick counts are consistent and input is clamped', () => {
    for (const m of MODES)
      for (const q of [1, 3, 8]) {
        const last = run(base(m, q)).at(-1)!;
        expect(last.finish.every((f) => f !== null)).toBe(true);
        expect(last.timeline.every((row) => row.length === last.t)).toBe(true);
      }
    expect(normalize({ mode: 'multi', jobs: JOBS, quantum: 99 }).quantum).toBe(LIMITS.maxQuantum);
    const manyBursts = Array.from({ length: 16 }, () => ({ kind: 'cpu' as const, len: 9999 }));
    const huge = run({
      mode: 'batch',
      jobs: [{ name: 'X', bursts: manyBursts }],
      quantum: 1,
    });
    expect(huge.length).toBeLessThanOrEqual(LIMITS.maxTicks + 1);
    expect(huge.at(-1)!.truncated).toBe(true);
    const hugeTrace = simulate({
      mode: 'batch',
      jobs: [{ name: 'X', bursts: manyBursts }],
      quantum: 1,
    });
    expect(hugeTrace.at(-1)!.narration.key).toBe('tick.truncated');
    expect(run({ mode: 'multi', jobs: [{ name: 'E', bursts: [] }], quantum: 1 }).length).toBe(1);
  });

  it('reports the finished job on tick.finish even when another job runs on the CPU', () => {
    const t = simulate({
      mode: 'multi',
      quantum: 2,
      jobs: [
        { name: 'A', bursts: [{ kind: 'cpu', len: 5 }] },
        { name: 'B', bursts: [{ kind: 'io', len: 2 }] },
      ],
    });
    const fin = t.find((s) => s.narration.key === 'tick.finish');
    expect(fin?.narration.params?.job).toBe('B');
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const m of MODES)
        for (const step of simulate({ mode: m, jobs: p.jobs, quantum: p.quantum })) {
          expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
          for (const mk of step.marks ?? []) expect(code.marks[mk], `${p.id}:${mk}`).toBeDefined();
        }
  });
  it('a requeued job picked ahead of jobs that just finished I/O is not told “no other job was ready”', () => {
    const tr = simulate({ mode: 'timeshare', jobs: PRESETS[1]!.jobs, quantum: 2 });
    for (const st of tr) {
      const others = st.state.timeline.some(
        (row, j) => j !== st.state.running && row[st.state.t - 1] === 'ready',
      );
      if (st.narration.key === 'tick.requeue') expect(others, `t=${st.state.t}`).toBe(false);
      if (st.narration.key === 'tick.requeueAhead') expect(others).toBe(true);
    }
    expect(tr.some((st) => st.narration.key === 'tick.requeueAhead')).toBe(true);
  });
  it('Fix10 L-system-evolution-01: a requeued job that finishes on its extra turn says why it ran on', () => {
    const mixed = PRESETS.find((p) => p.id === 'mixed')!;
    const tr = simulate({ mode: 'timeshare', jobs: mixed.jobs, quantum: 2 });
    const st = tr.find((x) => x.narration.key === 'tick.requeueFinish');
    expect(st?.narration.params).toMatchObject({ s: 11, t: 12, job: 'B' });
    expect(st?.marks).toEqual(['timeshare-finish', 'timeshare-requeue']);
    for (const p of PRESETS)
      for (let q = 1; q <= LIMITS.maxQuantum; q++)
        for (const m of MODES) {
          const t = simulate({ mode: m, jobs: p.jobs, quantum: q });
          t.forEach((x, k) => {
            if (x.narration.key !== 'tick.finish' || k === 0) return;
            const prev = t[k - 1]!.state;
            const others = x.state.timeline.some(
              (row, j) => j !== prev.running && row[x.state.t - 1] === 'ready',
            );
            // a plain “finishes” never follows a used-up slice while other jobs wait
            const sliceRanOut = prev.running !== null && prev.preempted === prev.running;
            expect(sliceRanOut && others, `${p.id}/${m}/q${q}`).toBe(false);
          });
        }
  });
  it('every switch after a used-up slice highlights requeue(j); every switch after I/O highlights start_io(j)', () => {
    for (const p of PRESETS)
      for (let q = 1; q <= LIMITS.maxQuantum; q++)
        for (const m of MODES) {
          const tr = simulate({ mode: m, jobs: p.jobs, quantum: q });
          tr.forEach((st, k) => {
            if (k === 0 || st.marks?.[0] === `${m}-end`) return;
            const prev = tr[k - 1]!.state;
            const r = prev.running;
            if (r === null) return;
            const marks = st.marks ?? [];
            if (prev.preempted === r)
              expect(marks, `${p.id}/${m}/q${q}#${k}`).toContain(`${m}-requeue`);
            else if (m !== 'batch' && st.state.running !== r && prev.finish[r] === null)
              expect(marks, `${p.id}/${m}/q${q}#${k}`).toContain(`${m}-io`);
          });
        }
  });
  it('every code mark is reached by some preset and time slice', () => {
    const traces = PRESETS.flatMap((p) =>
      MODES.flatMap((m) =>
        Array.from({ length: LIMITS.maxQuantum }, (_, q) =>
          simulate({ mode: m, jobs: p.jobs, quantum: q + 1 }),
        ),
      ),
    );
    // both presets keep some job ready at every time-sharing tick, so the idle branch is never taken
    expect(unusedMarks(code, traces, ['timeshare-idle'])).toEqual([]);
  });
  it('the time-sharing opening says "1 unit" for q = 1 and never "unit(s)"', () => {
    const at = (q: number) => simulate(base('timeshare', q))[0]!.narration;
    const one = at(1);
    expect(translate(strings.en, one.key, one.params)).toContain('a time slice of 1 unit,');
    const two = at(2);
    expect(translate(strings.en, two.key, two.params)).toContain('a time slice of 2 units,');
    expect(translate(strings['zh-TW'], two.key, two.params)).toContain('（2 單位）');
  });
  it('Fix16 L-U01-01: the last tick is narrated like any other; the summary is a step of its own', () => {
    for (const p of PRESETS)
      for (let q = 1; q <= LIMITS.maxQuantum; q++)
        for (const m of MODES) {
          const tr = simulate({ mode: m, jobs: p.jobs, quantum: q });
          const states = run({ mode: m, jobs: p.jobs, quantum: q });
          const where = `${p.id}/${m}/q${q}`;
          // one step per state, plus the summary
          expect(tr.length, where).toBe(states.length + 1);
          const [tick, end] = tr.slice(-2);
          expect(end!.narration.key, where).toBe('tick.end');
          expect(end!.marks, where).toEqual([`${m}-end`]);
          expect(end!.state, where).toBe(tick!.state);
          expect(tick!.narration.key, where).toMatch(/^tick\.(?!end|truncated)/);
          expect(tick!.marks?.[0], where).not.toBe(`${m}-end`);
        }
    // mixed, multiprogramming: C runs and finishes in the last unit after B finished at 14
    const mixed = PRESETS.find((p) => p.id === 'mixed')!;
    const tr = simulate({ mode: 'multi', jobs: mixed.jobs, quantum: mixed.quantum });
    const tick = tr.at(-2)!;
    expect(tick.narration.params).toMatchObject({ s: 14, t: 15 });
    expect(translate(strings.en, tick.narration.key, tick.narration.params)).toContain('C');
  });
});

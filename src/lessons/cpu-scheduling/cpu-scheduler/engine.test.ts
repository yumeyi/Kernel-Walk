import { describe, expect, it } from 'vitest';
import { linesFor } from '@/engine/code';
import { codeFor } from './code';
import {
  ALGORITHMS,
  compareAll,
  metrics,
  simulate,
  type Algorithm,
  type ProcessSpec,
  type SchedulerConfig,
} from './engine';
import { LIMITS, PRESETS } from './presets';
import { describeEvent } from './narrate';
import { strings } from './strings';

const fill = (s: string, p: Record<string, string | number> = {}) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(p[k]));

const cfg = (algorithm: Algorithm, extra: Partial<SchedulerConfig> = {}): SchedulerConfig => ({
  algorithm,
  quantum: 4,
  mlfqQuanta: [8, 16],
  aging: 0,
  contextSwitch: 0,
  ...extra,
});

const procs = (
  rows: [arrival: number, burst: number, priority?: number, queue?: number][],
): ProcessSpec[] =>
  rows.map(([arrival, burst, priority = 0, queue = 0], i) => ({
    id: `P${i + 1}`,
    arrival,
    burst,
    priority,
    queue,
  }));

const run = (p: ProcessSpec[], c: SchedulerConfig) => {
  const trace = simulate({ processes: p, config: c });
  const final = trace[trace.length - 1]!.state;
  const gantt = final.segments.map((s) => [
    s.kind === 'run' ? `P${s.proc! + 1}` : s.kind,
    s.start,
    s.end,
  ]);
  return { trace, final, gantt, m: metrics(trace) };
};

describe('cpu scheduler — textbook examples', () => {
  it('FCFS 24/3/3 has AWT 17; reordered 3/3/24 has AWT 3 (convoy effect)', () => {
    expect(
      run(
        procs([
          [0, 24],
          [0, 3],
          [0, 3],
        ]),
        cfg('fcfs'),
      ).m.avgWaiting,
    ).toBe(17);
    expect(
      run(
        procs([
          [0, 3],
          [0, 3],
          [0, 24],
        ]),
        cfg('fcfs'),
      ).m.avgWaiting,
    ).toBe(3);
  });

  const sjfSet = procs([
    [0, 9],
    [1, 4],
    [3, 1],
    [5, 3],
  ]);

  it('non-preemptive SJF: order P1,P3,P4,P2, AWT 5.75, response 0/12/6/5', () => {
    const r = run(sjfSet, cfg('sjf'));
    expect(r.gantt).toEqual([
      ['P1', 0, 9],
      ['P3', 9, 10],
      ['P4', 10, 13],
      ['P2', 13, 17],
    ]);
    expect(r.m.avgWaiting).toBe(5.75);
    expect(r.m.perProcess.map((x) => x.response)).toEqual([0, 12, 6, 5]);
  });

  it('SRTF: preemptions at 1 and 3, AWT 2.5, response 0/0/0/1', () => {
    const r = run(sjfSet, cfg('srtf'));
    expect(r.gantt).toEqual([
      ['P1', 0, 1],
      ['P2', 1, 3],
      ['P3', 3, 4],
      ['P2', 4, 6],
      ['P4', 6, 9],
      ['P1', 9, 17],
    ]);
    expect(r.m.avgWaiting).toBe(2.5);
    expect(r.m.perProcess.map((x) => x.response)).toEqual([0, 0, 0, 1]);
  });

  it('non-preemptive priority (project-chosen values): order P3,P1,P5,P2,P4, AWT 12.2 vs SJF 6.2', () => {
    const r = run(
      procs([
        [0, 6, 2],
        [0, 3, 4],
        [0, 8, 1],
        [0, 2, 5],
        [0, 4, 3],
      ]),
      cfg('priority'),
    );
    expect(r.gantt.map((g) => g[0])).toEqual(['P3', 'P1', 'P5', 'P2', 'P4']);
    expect(r.m.avgWaiting).toBeCloseTo(12.2);
    expect(r.m.perProcess.map((x) => x.waiting)).toEqual([8, 18, 0, 21, 14]);
  });

  it('RR q=4 on 24/3/3: AWT 17/3', () => {
    const r = run(
      procs([
        [0, 24],
        [0, 3],
        [0, 3],
      ]),
      cfg('rr', { quantum: 4 }),
    );
    expect(r.gantt).toEqual([
      ['P1', 0, 4],
      ['P2', 4, 7],
      ['P3', 7, 10],
      ['P1', 10, 30],
    ]);
    expect(r.m.avgWaiting).toBeCloseTo(17 / 3);
    expect(r.m.contextSwitches).toBe(3);
  });

  it('RR queues a new arrival before the process whose quantum just expired', () => {
    const r = run(
      procs([
        [0, 4],
        [2, 2],
      ]),
      cfg('rr', { quantum: 2 }),
    );
    expect(r.gantt).toEqual([
      ['P1', 0, 2],
      ['P2', 2, 4],
      ['P1', 4, 6],
    ]);
  });
});

describe('cpu scheduler — mechanics', () => {
  it('idles when nothing is ready', () => {
    const r = run(
      procs([
        [0, 2],
        [5, 1],
      ]),
      cfg('fcfs'),
    );
    expect(r.gantt).toEqual([
      ['P1', 0, 2],
      ['idle', 2, 5],
      ['P2', 5, 6],
    ]);
    expect(r.m.utilization).toBeCloseTo(3 / 6);
  });

  it('charges context-switch time between different processes only', () => {
    const r = run(
      procs([
        [0, 3],
        [0, 3],
      ]),
      cfg('fcfs', { contextSwitch: 1 }),
    );
    expect(r.gantt).toEqual([
      ['P1', 0, 3],
      ['cs', 3, 4],
      ['P2', 4, 7],
    ]);
    expect(r.m.perProcess[1]).toMatchObject({ waiting: 4, response: 4 });
    // a lone RR process never switches
    expect(run(procs([[0, 5]]), cfg('rr', { quantum: 2, contextSwitch: 1 })).gantt).toEqual([
      ['P1', 0, 5],
    ]);
  });

  it('MLFQ demotes a CPU-bound process through all levels', () => {
    const r = run(procs([[0, 30]]), cfg('mlfq', { mlfqQuanta: [8, 16] }));
    const levels = r.trace.filter((s) => s.state.cpu === 'run').map((s) => s.state.procs[0]!.level);
    expect(levels.slice(0, 8).every((l) => l === 0)).toBe(true);
    expect(levels.slice(8, 24).every((l) => l === 1)).toBe(true);
    expect(levels.slice(24).every((l) => l === 2)).toBe(true);
  });

  it('MLFQ: a new arrival in Q0 preempts a lower-level process, which resumes first', () => {
    const r = run(
      procs([
        [0, 10],
        [6, 2],
      ]),
      cfg('mlfq', { mlfqQuanta: [4, 8] }),
    );
    expect(r.gantt).toEqual([
      ['P1', 0, 6],
      ['P2', 6, 8],
      ['P1', 8, 12],
    ]);
  });

  it('MLQ: foreground queue has absolute priority over background', () => {
    const r = run(
      procs([
        [0, 5, 0, 1],
        [2, 2, 0, 0],
      ]),
      cfg('mlq', { quantum: 4 }),
    );
    expect(r.gantt).toEqual([
      ['P1', 0, 2],
      ['P2', 2, 4],
      ['P1', 4, 7],
    ]);
  });

  it('aging lets a low-priority process run before an endless stream of high-priority work', () => {
    const p = procs([
      [0, 2, 1],
      [0, 2, 5],
      [2, 2, 1],
      [4, 2, 1],
      [6, 2, 1],
      [8, 2, 1],
    ]);
    const starve = run(p, cfg('priority-p'));
    const aged = run(p, cfg('priority-p', { aging: 2 }));
    expect(starve.m.perProcess[1]!.completion).toBe(12);
    expect(aged.m.perProcess[1]!.completion).toBe(10);
  });

  it('starvation preset: aging 2 cuts P2 waiting from 21 to 9, in both priority modes (S-cpu-scheduling-02)', () => {
    const preset = PRESETS.find((x) => x.id === 'starvation')!;
    const wait = (algorithm: 'priority' | 'priority-p', aging: number) =>
      run(preset.input.processes, { ...preset.input.config, algorithm, aging }).m.perProcess[1]!
        .waiting;
    for (const alg of ['priority', 'priority-p'] as const) {
      expect(wait(alg, 0)).toBe(21);
      expect(wait(alg, 2)).toBe(9);
    }
    expect(preset.input.processes.length).toBeLessThanOrEqual(LIMITS.maxProcs);
  });

  it('aging can preempt the running process on the exact tick the waiting threshold is reached', () => {
    const r = run(
      procs([
        [0, 6, 3],
        [0, 2, 4],
      ]),
      cfg('priority-p', { aging: 2 }),
    );
    // P2 waits [0,2) -> ages from 4 to 3 at t=2 (tie with P1, stays ready), waits [2,4) -> ages to 2 at t=4 and preempts immediately.
    expect(r.gantt).toEqual([
      ['P1', 0, 4],
      ['P2', 4, 6],
      ['P1', 6, 8],
    ]);
  });

  it('every step is a consistent snapshot', () => {
    const r = run(sjfSet(), cfg('srtf', { contextSwitch: 1 }));
    for (const s of r.trace) {
      const running = s.state.procs.filter((x) => x.state === 'running' && s.state.cpu === 'run');
      expect(running.length).toBeLessThanOrEqual(1);
      expect(s.state.procs.every((x) => x.remaining >= 0)).toBe(true);
    }
    expect(r.final.done).toBe(true);
  });

  it('handles maximum allowed UI limits across all algorithms without throwing', () => {
    const maxProcs: ProcessSpec[] = Array.from({ length: LIMITS.maxProcs }, (_, i) => ({
      id: `P${i + 1}`,
      arrival: LIMITS.arrival[1],
      burst: LIMITS.burst[1],
      priority: i % 5,
      queue: i % 2,
    }));
    const input = {
      processes: maxProcs,
      config: cfg('rr', { quantum: LIMITS.quantum[0], contextSwitch: LIMITS.cs[1] }),
    };
    const results = compareAll(input);
    expect(results).toHaveLength(ALGORITHMS.length);
  });

  it('repairs invalid hand-built input instead of throwing or emitting NaN', () => {
    const bad = {
      processes: [
        { id: '', arrival: Number.NaN, burst: Number.POSITIVE_INFINITY, priority: -3, queue: 7 },
        { id: 'X', arrival: -5, burst: -1, priority: Number.NaN, queue: -1 },
      ],
      config: {
        algorithm: 'nope' as never,
        quantum: Number.NaN,
        mlfqQuanta: [0, Number.NaN] as [number, number],
        aging: -1,
        contextSwitch: Number.POSITIVE_INFINITY,
      },
    };
    for (const algorithm of ALGORITHMS) {
      const trace = simulate({ ...bad, config: { ...bad.config, algorithm } });
      expect(trace.length).toBeGreaterThan(0);
      const finite = (v: unknown): boolean =>
        typeof v === 'number'
          ? Number.isFinite(v)
          : v && typeof v === 'object'
            ? Object.values(v).every(finite)
            : true;
      expect(finite(trace), algorithm).toBe(true);
    }
    expect(simulate(bad).at(-1)!.state.procs).toHaveLength(2);
  });

  it('all presets emit valid narration keys and code marks', () => {
    for (const preset of PRESETS) {
      const trace = simulate(preset.input);
      const code = codeFor(preset.input.config.algorithm);
      for (const s of trace) {
        expect(strings.en[s.narration.key]).toBeTruthy();
        for (const m of s.marks ?? []) {
          expect(linesFor(code, [m]).length, `${preset.id}: unknown mark "${m}"`).toBeGreaterThan(
            0,
          );
        }
      }
    }
  });

  it('never produces negative waiting time or inflated throughput if MAX_TIME truncates a run', () => {
    const huge = procs([
      [0, 1500],
      [10, 1500],
    ]);
    const trace = simulate({ processes: huge, config: cfg('fcfs') });
    expect(trace.at(-1)!.state.truncated).toBe(true);
    const m = metrics(trace);
    expect(m.perProcess.every((p) => p.waiting >= 0 && p.turnaround >= 0)).toBe(true);
    // Only P1 finished within MAX_TIME=2000; P2 has not completed yet.
    expect(m.throughput).toBeCloseTo(1 / m.makespan);
  });

  it('a process that arrived during a switch preempts after it with its own mark and narration', () => {
    // SJF set, SRTF, cs 5: P1 runs [0,1); P2 (arrived 1) beats it → switch [1,6); P3 arrives at 3,
    // during the switch, and preempts P2 at t = 6 before P2 has run.
    for (const alg of ['srtf', 'priority-p', 'mlq', 'mlfq'] as const) {
      const p =
        alg === 'srtf'
          ? sjfSet()
          : alg === 'mlfq'
            ? procs([
                [0, 9],
                [0, 9],
                [9, 2],
              ])
            : procs([
                [0, 1, 1, 0],
                [0, 9, 3, 1],
                [3, 2, 2, 0],
              ]);
      const r = run(p, cfg(alg, { contextSwitch: 5, mlfqQuanta: [1, 1] }));
      const steps = r.trace.filter((s) => s.state.events.some((e) => e.kind === 'preempt'));
      expect(steps.length, alg).toBeGreaterThan(0);
      for (const s of steps) {
        const e = s.state.events.find((x) => x.kind === 'preempt')!;
        if (e.kind !== 'preempt') continue;
        const arrivedNow = s.state.events.some((x) => x.kind === 'arrive' && x.proc === e.by);
        expect(e.reason === 'arrival', alg).toBe(arrivedNow);
        if (e.reason === 'switch' || e.reason === 'switch-aging') {
          // The preempted process was switched in and never ran since.
          const prev = r.trace[r.trace.indexOf(s) - 1]!.state;
          expect(prev.cpu).toBe('cs');
          expect(prev.cpuProc).toBe(e.proc);
        }
        expect(s.marks).toContain(
          e.reason === 'switch' || e.reason === 'switch-aging'
            ? 'preempt-switch'
            : e.reason === 'aging'
              ? 'preempt-aging'
              : 'preempt',
        );
      }
      expect(
        steps.some((s) => s.marks?.includes('preempt-switch')),
        `${alg}: an after-switch preemption`,
      ).toBe(true);
      expect(linesFor(codeFor(alg), ['preempt-switch']).length).toBe(1);
    }
    const r = run(sjfSet(), cfg('srtf', { contextSwitch: 5 }));
    const s = r.trace.find((x) => x.marks?.includes('preempt-switch'))!;
    expect(s.state.time).toBe(6);
    expect(s.marks).not.toContain('preempt');
    const e = s.state.events.find((x) => x.kind === 'preempt')!;
    expect(describeEvent(s.state, e, (k, p) => fill(strings.en[k], p))).toMatch(
      /during the switch/,
    );
  });

  it('a process raised by aging during a switch is not narrated as arriving during it (Fix13)', () => {
    // P3 runs [2,3); P2 (arrived 3) preempts → switch; P1 (arrived 5) preempts → switch; P1 runs to
    // 10; switch to P3 [10,12); P2 (waiting since 3) is aged to priority 2 at t = 11, during that
    // switch, and preempts P3 at t = 12 before P3 runs.
    const r = run(
      procs([
        [5, 3, 2],
        [3, 4, 4],
        [2, 2, 5],
      ]),
      cfg('priority-p', { aging: 3, contextSwitch: 2 }),
    );
    const aged = r.trace.find((x) => x.state.time === 11)!;
    expect(aged.state.events).toContainEqual({ kind: 'aging', proc: 1, priority: 2 });
    expect(aged.state.cpu).toBe('cs');
    const s = r.trace.find((x) => x.state.time === 12)!;
    const e = s.state.events.find((x) => x.kind === 'preempt')!;
    expect(e).toEqual({ kind: 'preempt', proc: 2, by: 1, reason: 'switch-aging' });
    expect(s.marks).toContain('preempt-switch');
    const tr =
      (lang: 'en' | 'zh-TW') => (k: keyof typeof strings.en, p?: Record<string, string | number>) =>
        fill(strings[lang][k], p);
    expect(describeEvent(s.state, e, tr('en'))).toBe(
      'P2 was raised by aging during the switch and beats P3, which was just switched in: P3 is preempted before it runs.',
    );
    expect(describeEvent(s.state, e, tr('en'))).not.toMatch(/arrived/);
    expect(describeEvent(s.state, e, tr('zh-TW'))).toMatch(/因老化/);
    expect(describeEvent(s.state, e, tr('zh-TW'))).not.toMatch(/到達/);
  });

  it('an arrival or aging at the tick a switch completes preempts "before it runs", not "the running" process (Fix14 L-cpu-scheduler-01)', () => {
    const tr =
      (lang: 'en' | 'zh-TW') => (k: keyof typeof strings.en, p?: Record<string, string | number>) =>
        fill(strings[lang][k], p);
    // SJF set, SRTF, cs 2: P1 runs [0,1); switch to P2 [1,3); P3 arrives at 3 and beats P2 at once.
    const r = run(sjfSet(), cfg('srtf', { contextSwitch: 2 }));
    const s = r.trace.find((x) => x.state.time === 3)!;
    const e = s.state.events.find((x) => x.kind === 'preempt')!;
    expect(e).toEqual({ kind: 'preempt', proc: 1, by: 2, reason: 'arrival', beforeRun: true });
    expect(s.marks).toContain('preempt');
    expect(describeEvent(s.state, e, tr('en'))).toBe(
      'P3 arrives just as the switch to P2 completes and beats it: P2 is preempted before it runs.',
    );
    expect(describeEvent(s.state, e, tr('en'))).not.toMatch(/running/);
    expect(describeEvent(s.state, e, tr('zh-TW'))).not.toMatch(/正在執行/);
    // Starvation preset, preemptive priority, cs 2, aging 1: the aged process beats P3 at t = 5.
    const st = PRESETS.find((x) => x.id === 'starvation')!.input;
    const r2 = run(st.processes, cfg('priority-p', { contextSwitch: 2, aging: 1 }));
    const s2 = r2.trace.find((x) =>
      x.state.events.some((y) => y.kind === 'preempt' && y.reason === 'aging' && y.beforeRun),
    )!;
    expect(s2.state.time).toBe(5);
    const e2 = s2.state.events.find((x) => x.kind === 'preempt')!;
    expect(s2.marks).toContain('preempt-aging');
    expect(describeEvent(s2.state, e2, tr('en'))).toMatch(
      /is raised by aging just as the switch to P\d completes/,
    );
    expect(describeEvent(s2.state, e2, tr('zh-TW'))).toMatch(/剛完成時因老化提升/);
  });

  it('beforeRun is set exactly when the preempted process was switched in and has not run (Fix14)', () => {
    for (const preset of PRESETS) {
      for (const alg of ['srtf', 'priority-p', 'mlq', 'mlfq'] as const) {
        for (const contextSwitch of [0, 1, 2, 3]) {
          for (const aging of [0, 1, 2]) {
            const r = run(
              preset.input.processes,
              cfg(alg, { ...preset.input.config, algorithm: alg, contextSwitch, aging }),
            );
            r.trace.forEach((s, i) => {
              for (const e of s.state.events) {
                if (e.kind !== 'preempt') continue;
                const prev = r.trace[i - 1]?.state;
                const fresh = prev?.cpu === 'cs' && prev.cpuProc === e.proc;
                if (e.reason === 'arrival' || e.reason === 'aging') {
                  expect(e.beforeRun === true, `${preset.id}/${alg}/${contextSwitch}`).toBe(fresh);
                } else {
                  expect(e.beforeRun).toBeUndefined();
                }
              }
            });
          }
        }
      }
    }
  });

  it('counts every initiated context switch accurately even when preempted right after a switch', () => {
    // P1 runs [0..1), P2 arrives at 1 with shorter remaining? Here P1 finishes at 1, CS to P2 [1..2),
    // then P3 arrives at 2 with higher priority than P2 before P2 ever executes a tick → CS to P3 [2..3).
    const r = run(
      procs([
        [0, 1, 2],
        [0, 5, 3],
        [2, 2, 1],
      ]),
      cfg('priority-p', { contextSwitch: 1 }),
    );
    const csSegments = r.final.segments.filter((s) => s.kind === 'cs').length;
    expect(r.m.contextSwitches).toBe(csSegments);
  });
});

function sjfSet() {
  return procs([
    [0, 9],
    [1, 4],
    [3, 1],
    [5, 3],
  ]);
}

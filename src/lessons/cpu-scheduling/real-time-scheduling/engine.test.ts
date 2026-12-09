import contentEn from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import { code } from './code';
import { translate } from '@/i18n/locales';
import { LIMITS, metrics, missedAt, rmBound, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('real-time-scheduling engine', () => {
  it('matches CONTENT_REVIEW.md §2 RM benchmark: (3,1),(4,1),(12,4) exceeds bound 0.780 yet meets all deadlines in hyperperiod 12', () => {
    const preset = PRESETS.find((p) => p.id === 'rm-exceeds-bound')!;
    const trace = simulate(preset.input);
    const m = metrics(trace);

    expect(m.utilization).toBeCloseTo(11 / 12, 9);
    expect(rmBound(3)).toBeCloseTo(0.77976, 4);
    expect(m.utilization).toBeGreaterThan(m.rmBound);
    expect(m.horizon).toBe(12);
    expect(m.misses).toBe(0);
  });

  it('shows RM missing a deadline on (10,5),(16,7) while EDF finishes hyperperiod 80 with 0 misses', () => {
    const rmPreset = PRESETS.find((p) => p.id === 'rm-miss')!;
    const edfPreset = PRESETS.find((p) => p.id === 'edf-saves')!;

    const rmTrace = simulate(rmPreset.input);
    const edfTrace = simulate(edfPreset.input);
    const rmM = metrics(rmTrace);
    const edfM = metrics(edfTrace);

    expect(rmM.misses).toBeGreaterThan(0);
    expect(rmTrace.at(-1)!.state.misses[0]).toEqual({ task: 1, time: 16 });
    expect(edfM.horizon).toBe(80);
    expect(edfM.misses).toBe(0);
  });

  it('a miss step that also releases and runs a job narrates the release and the running job', () => {
    for (const p of PRESETS) {
      for (const mode of ['rm', 'edf'] as const) {
        for (const s of simulate({ ...p.input, mode })) {
          const m = s.marks ?? [];
          if (!m.includes('miss') || s.state.done) continue;
          if (m.includes('release') && s.state.running !== null) {
            expect(s.narration.key).toBe('step.missRelease');
            expect(s.narration.params?.task).toBe(s.state.tasks[s.state.running]!.id);
          } else expect(s.narration.key).toBe('step.miss');
        }
      }
    }
    const t16 = simulate(PRESETS.find((p) => p.id === 'rm-miss')!.input)[16]!;
    expect(t16.narration.key).toBe('step.missRelease');
    expect(t16.narration.params).toMatchObject({ missed: ['T2'], task: 'T2' });
  });

  it('misses deadlines under both RM and EDF when utilization > 1.0', () => {
    const over = PRESETS.find((p) => p.id === 'overloaded')!;
    expect(metrics(simulate(over.input)).misses).toBeGreaterThan(0);
    expect(metrics(simulate({ ...over.input, mode: 'rm' })).misses).toBeGreaterThan(0);
  });

  it('does not claim a whole hyperperiod without misses when the run is capped', () => {
    // lcm(4, 21) = 84 > 80. Under RM, U = 2/4 + 9/21 ≈ 0.93 is above the bound 0.83, so the test
    // cannot tell: the closing step must not claim more than the 80 ticks it simulated.
    const trace = simulate({
      mode: 'rm',
      tasks: [
        { id: 'T1', period: 4, exec: 2 },
        { id: 'T2', period: 21, exec: 9 },
      ],
      interruptLatencyUs: 1,
      dispatchLatencyUs: 1,
    });
    const last = trace[trace.length - 1]!;
    expect(last.state.hyperperiodCapped).toBe(true);
    expect(['step.doneOkCapped', 'step.doneMissCapped']).toContain(last.narration.key);
  });

  it.each(['rm', 'edf'] as const)(
    'a capped %s run the utilization test guarantees does not say later jobs can miss (M-cpu-scheduling-05)',
    (mode) => {
      // lcm(9, 10) = 90 > 80, U = 2/9 + 2/10 ≈ 0.42 ≤ the RM bound 0.83
      const trace = simulate({
        mode,
        tasks: [
          { id: 'T1', period: 9, exec: 2 },
          { id: 'T2', period: 10, exec: 2 },
        ],
        interruptLatencyUs: 1,
        dispatchLatencyUs: 1,
      });
      const last = trace[trace.length - 1]!;
      expect(last.state.hyperperiodCapped).toBe(true);
      expect(last.narration.key).toBe('step.doneOkCappedSafe');
    },
  );

  it('cuts a Gantt block at every release of its task, so a dropped job and the next are separate (S-cpu-scheduling-03)', () => {
    for (const p of PRESETS) {
      for (const mode of ['rm', 'edf'] as const) {
        const input = { ...p.input, mode };
        const final = simulate(input).at(-1)!.state;
        const segs = final.segments;
        for (const [k, sg] of segs.entries()) {
          if (sg.kind !== 'run') continue;
          const period = input.tasks[sg.proc!]!.period;
          for (let t = sg.start + 1; t < sg.end; t++) expect(t % period).not.toBe(0);
          const prev = segs[k - 1];
          if (prev?.kind === 'run' && prev.proc === sg.proc && prev.end === sg.start) {
            expect(sg.start % period).toBe(0);
          }
        }
      }
    }
    // rm-miss: T2's late job runs [15, 16), is dropped at 16, and the new T2 job starts a new block.
    const rmMiss = simulate(PRESETS.find((x) => x.id === 'rm-miss')!.input).at(-1)!.state;
    expect(
      rmMiss.segments.filter((sg) => sg.proc === 1).map((sg) => [sg.start, sg.end]),
    ).toContainEqual([15, 16]);
    expect(rmMiss.segments.some((sg) => sg.proc === 1 && sg.start === 16)).toBe(true);
  });

  it('an equal deadline does not preempt the running job (L-cpu-scheduling-08, Linux)', () => {
    // At t = 4, T1's new job and the running T2 both have deadline 8: T2 keeps the CPU.
    const trace = simulate({
      mode: 'edf',
      tasks: [
        { id: 'T1', period: 4, exec: 2 },
        { id: 'T2', period: 8, exec: 4 },
      ],
      interruptLatencyUs: 1,
      dispatchLatencyUs: 1,
    });
    expect(metrics(trace).preemptions).toBe(0);
    expect(trace.some((s) => s.marks?.includes('preempt'))).toBe(false);
  });

  it('emits valid strings keys and code marks and survives worst-case limits', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const trace = simulate(p.input);
      for (const s of trace) {
        expect(keys.has(s.narration.key), s.narration.key).toBe(true);
        for (const m of s.marks ?? []) {
          expect(code.marks[m]?.length ?? 0, `${p.id}: unknown mark ${m}`).toBeGreaterThan(0);
        }
      }
    }

    const worst = simulate({
      mode: 'edf',
      tasks: Array.from({ length: LIMITS.maxTasks + 2 }, (_, i) => ({
        id: `T${i + 1}`,
        period: 2,
        exec: 99,
      })),
      interruptLatencyUs: 999,
      dispatchLatencyUs: -5,
    });
    expect(worst.at(-1)!.state.done).toBe(true);
    expect(worst.at(-1)!.state.tasks).toHaveLength(LIMITS.maxTasks);
  });
});

describe('real-time-scheduling lesson text', () => {
  it('Fix16 L-U06-04: a miss is marked only where it happens, and a miss at the horizon is told', () => {
    const rm = simulate(PRESETS.find((p) => p.id === 'rm-miss')!.input);
    expect(rm.map((_, i) => i).filter((i) => missedAt(rm, i))).toEqual([16]);
    const over = PRESETS.find((p) => p.id === 'overloaded')!.input;
    const tr = simulate({ ...over, mode: 'edf' });
    const last = tr.at(-1)!;
    expect(missedAt(tr, tr.length - 1)).toBe(true);
    expect(last.narration.key).toBe('step.doneMissNow');
    expect(translate(strings.en, last.narration.key, last.narration.params)).toMatch(
      /^t = 20: DEADLINE MISS on T2! Completed 20-tick horizon with 2 deadline misses\.$/,
    );
    // every step where a miss happens names it
    for (const p of PRESETS)
      for (const mode of ['rm', 'edf'] as const) {
        const trace = simulate({ ...p.input, mode });
        trace.forEach((s, i) => {
          if (missedAt(trace, i))
            expect(s.narration.params?.missed, `${p.id} ${mode} #${i}`).toBeDefined();
          else expect(s.narration.params?.missed).toBeUndefined();
        });
      }
  });

  it('describes soft real time without a contrasting "whereas"', () => {
    // Regression: "degrades quality, whereas critical tasks get priority" read as a contrast.
    expect(contentEn).not.toMatch(/degrades quality, whereas/);
  });
});

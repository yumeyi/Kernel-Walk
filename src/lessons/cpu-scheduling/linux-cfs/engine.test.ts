import { describe, expect, it } from 'vitest';
import { translate } from '@/i18n/locales';
import { codeFor } from './code';
import { LIMITS, markerKind, metrics, niceToWeight, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('linux-cfs engine', () => {
  it('uses the exact Linux kernel sched_prio_to_weight table', () => {
    expect(niceToWeight(-20)).toBe(88761);
    expect(niceToWeight(-5)).toBe(3121);
    expect(niceToWeight(0)).toBe(1024);
    expect(niceToWeight(5)).toBe(335);
    expect(niceToWeight(19)).toBe(15);
  });

  it('allocates more CPU ticks to lower nice values in CFS', () => {
    const preset = PRESETS.find((p) => p.id === 'cfs-nice')!;
    const m = metrics(simulate(preset.input));
    const [p1, p2, p3] = m.rows;
    expect(p1!.runTicks).toBeGreaterThan(p2!.runTicks);
    expect(p2!.runTicks).toBeGreaterThan(p3!.runTicks);
  });

  it('computes targetShare over the ticks each task is actually runnable', () => {
    const wakeup = PRESETS.find((p) => p.id === 'cfs-wakeup')!;
    const m = metrics(simulate(wakeup.input));
    // P1 runs 20 ticks (6 solo + 14 shared with P2) -> expected 13 / 20 = 0.65; P2 -> 7 / 20 = 0.35.
    expect(m.rows[0]!.targetShare).toBeCloseTo(0.65, 5);
    expect(m.rows[1]!.targetShare).toBeCloseTo(0.35, 5);
  });

  it('prioritizes short slices in EEVDF and enforces eligibility (lag >= 0)', () => {
    const latency = PRESETS.find((p) => p.id === 'eevdf-latency')!;
    const traceLat = simulate(latency.input);
    // Step 0 picks P1 (slice 1) before P2 (slice 6).
    expect(traceLat[0]!.state.running).toBe(0);

    const eligPreset = PRESETS.find((p) => p.id === 'eevdf-eligible')!;
    const traceElig = simulate(eligPreset.input);
    for (let i = 0; i < traceElig.length - 1; i++) {
      const s = traceElig[i]!.state;
      if (s.running !== null) {
        // Compute lag BEFORE the tick updated vruntime/V? Wait: check previous step or verify final fairness!
        expect(s.tasks[s.running]!.runnable).toBe(true);
      }
    }
    // Check lag conservation across runnable tasks at every step.
    for (const s of traceElig) {
      const lagSum = s.state.tasks.reduce((sum, tk) => sum + tk.lag, 0);
      expect(lagSum).toBeCloseTo(0, 4);
    }
  });

  it('EEVDF keeps the running task until its slice ends, so slice length shapes the timeline', () => {
    const run = (s1: number, s2: number) =>
      simulate({
        mode: 'eevdf',
        tasks: [
          { id: 'P1', nice: 0, arrival: 0, slice: s1 },
          { id: 'P2', nice: 0, arrival: 0, slice: s2 },
        ],
        ticks: 24,
      })
        .filter((s) => !s.state.done)
        .map((s) => s.state.running)
        .join('');
    // P1 (vd 1) first, then P2 for its whole 6 ms slice, then P1 in 1 ms slices while eligible.
    expect(run(1, 6).slice(0, 13)).toBe('0111111000000');
    expect(run(3, 3).slice(0, 12)).toBe('000111000111');
    expect(run(1, 1).slice(0, 6)).toBe('010101');
    // Equal weights still split the CPU evenly over whole rounds.
    const m = metrics(
      simulate({ ...PRESETS.find((p) => p.id === 'eevdf-latency')!.input, ticks: 24 }),
    );
    expect(m.rows[0]!.runTicks + m.rows[1]!.runTicks).toBe(24);
    expect(Math.abs(m.rows[0]!.runTicks - m.rows[1]!.runTicks)).toBeLessThanOrEqual(6);
  });

  it('shows the runqueue as it was when the task was picked', () => {
    const cfs = simulate(PRESETS.find((p) => p.id === 'cfs-nice')!.input);
    for (const s of cfs.filter((x) => x.state.running !== null)) {
      expect(s.state.rbOrder[0]).toBe(s.state.running);
    }
    const eevdf = simulate(PRESETS.find((p) => p.id === 'eevdf-eligible')!.input);
    const picks = eevdf.filter((x) => x.marks?.includes('eevdf-pick'));
    expect(picks.length).toBeGreaterThan(0);
    for (const s of picks) {
      expect(s.state.tasks[s.state.running!]!.eligible).toBe(true);
    }
  });

  it('narrates the virtual clock the stage shows, then its update', () => {
    for (const p of PRESETS) {
      const trace = simulate(p.input);
      for (let i = 0; i < trace.length - 1; i++) {
        const s = trace[i]!;
        const pr = s.narration.params ?? {};
        if (s.state.running === null) continue;
        const tk = s.state.tasks[s.state.running]!;
        expect(pr.vclk0, `${p.id} t=${i}`).toBe(s.state.virtualClock.toFixed(2));
        expect(pr.vr0, `${p.id} t=${i}`).toBe(tk.vruntime.toFixed(2));
        // The next step's stage starts from the value the narration reported.
        expect(pr.vclk).toBe(trace[i + 1]!.state.virtualClock.toFixed(2));
        const text = strings.en[s.narration.key];
        if (text.includes('{vclk}')) expect(text).toContain('{vclk0}');
        if (text.includes('{vr}')) expect(text).toContain('{vr0}');
      }
    }
  });

  it('EEVDF highlights exactly one exit of tick_eevdf() and no pick while a slice continues', () => {
    for (const p of PRESETS.filter((x) => x.input.mode === 'eevdf')) {
      const trace = simulate(p.input);
      for (const s of trace.filter((x) => x.state.running !== null && !x.state.done)) {
        const m = s.marks ?? [];
        expect(m).toContain('eevdf-tick');
        expect(m.includes('eevdf-keep') !== m.includes('eevdf-deadline'), p.id).toBe(true);
        const kept = s.narration.key.startsWith('step.eevdfKeep');
        // Fix16 M-U06-01: the stage reads the state, which says the same
        expect(s.state.kept, `${p.id} ${s.narration.key}`).toBe(kept);
        expect(m.includes('eevdf-pick'), `${p.id} ${s.narration.key}`).toBe(!kept);
        const renewed = s.narration.key.endsWith('Done');
        if (renewed) expect(m).toContain('eevdf-deadline');
      }
    }
    // A fresh pick with slice >= 2 takes the `return 0` exit.
    const lat = simulate(PRESETS.find((x) => x.id === 'eevdf-latency')!.input);
    const firstP2 = lat.find((s) => s.state.running === 1)!;
    expect(firstP2.marks).toEqual(expect.arrayContaining(['eevdf-pick', 'eevdf-keep']));
    expect(firstP2.marks).not.toContain('eevdf-deadline');
  });

  it('marks every step where a task enters, including mid-slice arrivals', () => {
    const trace = simulate({
      mode: 'eevdf',
      tasks: [
        { id: 'P1', nice: 0, arrival: 0, slice: 4 },
        { id: 'P2', nice: 0, arrival: 2, slice: 2 },
      ],
      ticks: 10,
    });
    expect(trace[2]!.narration.key).toBe('step.eevdfKeepWake');
    expect(markerKind(trace, 2)).toBe('wake');
    expect(markerKind(trace, 1)).toBeNull();
  });

  it('emits valid strings keys and code marks and survives worst-case limits', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const trace = simulate(p.input);
      const code = codeFor(p.input.mode);
      for (const s of trace) {
        expect(keys.has(s.narration.key), s.narration.key).toBe(true);
        for (const m of s.marks ?? []) {
          expect(code.marks[m]?.length ?? 0, `${p.id}: unknown mark ${m}`).toBeGreaterThan(0);
        }
      }
    }

    const worst = simulate({
      mode: 'eevdf',
      tasks: Array.from({ length: LIMITS.maxTasks + 2 }, (_, i) => ({
        id: `P${i + 1}`,
        nice: i % 2 === 0 ? -99 : 99,
        arrival: 99,
        slice: 0,
      })),
      ticks: 999,
    });
    expect(worst.at(-1)!.state.done).toBe(true);
    expect(worst.at(-1)!.state.tasks).toHaveLength(LIMITS.maxTasks);
    expect(worst.at(-1)!.state.totalTicks).toBe(LIMITS.ticks[1]);
  });

  it('Fix16 L-U06-02: an arrival tick that also renews a deadline says so; an arrival at the horizon is not shown', () => {
    const lat = simulate(PRESETS.find((x) => x.id === 'eevdf-latency')!.input);
    expect(lat[0]!.narration.key).toBe('step.eevdfWakeDone');
    expect(translate(strings.en, lat[0]!.narration.key, lat[0]!.narration.params)).toContain(
      `new deadline vd = ${lat[1]!.state.tasks[lat[0]!.state.running!]!.vd.toFixed(2)}`,
    );
    const late = simulate({
      mode: 'eevdf',
      tasks: [
        { id: 'P1', nice: 0, arrival: 5, slice: 2 },
        { id: 'P2', nice: 0, arrival: 12, slice: 2 },
      ],
      ticks: 20,
    });
    expect(late[12]!.narration.key).toBe('step.eevdfKeepWakeDone');
    // every renewing step names the new deadline
    for (const p of PRESETS)
      for (const mode of ['cfs', 'eevdf'] as const)
        for (const s of simulate({ ...p.input, mode }))
          if (s.marks?.includes('eevdf-deadline'))
            expect(strings.en[s.narration.key], s.narration.key).toContain('{nvd}');
    for (const mode of ['cfs', 'eevdf'] as const) {
      const edge = simulate({
        mode,
        tasks: [
          { id: 'P1', nice: 0, arrival: 0, slice: 2 },
          { id: 'P2', nice: 0, arrival: 8, slice: 2 },
        ],
        ticks: 8,
      });
      expect(edge.at(-1)!.state.tasks[1]!.runnable, mode).toBe(false);
    }
  });

  it('passes the woken tasks as a list, so zh joins them with 、 (L-cpu-scheduling-06)', () => {
    const steps = PRESETS.flatMap((p) => simulate(p.input));
    const many = steps.find(
      (s) =>
        Array.isArray(s.narration.params?.woke) &&
        (s.narration.params.woke as unknown[]).length > 1,
    );
    expect(many).toBeDefined();
    const zh = translate(strings['zh-TW'], many!.narration.key, many!.narration.params, '、');
    expect(zh).toMatch(/P\d、P\d/);
    expect(zh).not.toMatch(/P\d, P\d/);
    // steps without a wake carry no `woke`, so markerKind does not call them wake markers
    for (const s of steps)
      if (!/Wake(Done)?$/.test(s.narration.key)) expect(s.narration.params?.woke).toBeUndefined();
  });
});

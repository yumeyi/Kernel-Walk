import { describe, expect, it } from 'vitest';
import { codeFor } from './code';
import { LIMITS, metrics, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('multiprocessor-scheduling engine', () => {
  it('reduces makespan with pull balancing under soft affinity compared to hard affinity', () => {
    const pullPreset = PRESETS.find((p) => p.id === 'mqms-pull')!;
    const hardPreset = PRESETS.find((p) => p.id === 'mqms-hard')!;
    const pullM = metrics(simulate(pullPreset.input));
    const hardM = metrics(simulate(hardPreset.input));

    expect(pullM.makespan).toBeLessThan(hardM.makespan);
    expect(pullM.migrations).toBeGreaterThan(0);
    expect(hardM.migrations).toBe(0);
  });

  it('causes task migrations in common-queue SQMS when tasks rotate across cores', () => {
    const sqms = PRESETS.find((p) => p.id === 'sqms-bounce')!;
    const m = metrics(simulate(sqms.input));
    expect(m.migrations).toBeGreaterThan(0);
  });

  it('eliminates NUMA stalls when NUMA-aware placement pins tasks to their home node', () => {
    const remotePreset = PRESETS.find((p) => p.id === 'numa-remote')!;
    const remoteM = metrics(simulate(remotePreset.input));
    const localM = metrics(simulate({ ...remotePreset.input, numaAware: true }));

    expect(remoteM.numaStalls).toBeGreaterThan(0);
    expect(localM.numaStalls).toBe(0);
    expect(localM.makespan).toBeLessThan(remoteM.makespan);
  });

  it('routes heavy bursts to the Big core in HMP-aware mode', () => {
    const hmpPreset = PRESETS.find((p) => p.id === 'big-little')!;
    const awareM = metrics(simulate(hmpPreset.input));
    const blindM = metrics(simulate({ ...hmpPreset.input, hmpAware: false }));
    expect(awareM.makespan).toBeLessThan(blindM.makespan);
  });

  it('emits valid strings keys and code marks for all presets and handles worst-case limits', () => {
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
      mode: 'per-core',
      procs: Array.from({ length: LIMITS.maxProcs + 2 }, (_, i) => ({
        id: `P${i + 1}`,
        burst: LIMITS.burst[1] * 5,
        initialCore: 0,
        homeNode: 1,
      })),
      quantum: 0,
      affinity: 'soft',
      balance: 'push',
      numaAware: false,
      hmpAware: false,
    });
    expect(worst.at(-1)!.state.done).toBe(true);
    expect(worst.at(-1)!.state.procs).toHaveLength(LIMITS.maxProcs);
  });
  it('pull balancing never steals the only task an idle core is about to start itself', () => {
    const tr = simulate({
      mode: 'per-core',
      procs: [
        { id: 'P1', burst: 2, initialCore: 0, homeNode: 0 },
        { id: 'P2', burst: 2, initialCore: 1, homeNode: 1 },
        { id: 'P3', burst: 4, initialCore: 1, homeNode: 1 },
      ],
      quantum: 4,
      affinity: 'soft',
      balance: 'pull',
      numaAware: true,
      hmpAware: true,
    });
    for (const st of tr) expect(st.marks ?? [], `t=${st.state.time}`).not.toContain('percore-pull');
    expect(metrics(tr).migrations).toBe(0);
  });
  it('highlights dispatch and HMP routing only on the ticks they happen', () => {
    for (const p of PRESETS) {
      for (const hmpAware of [true, false]) {
        const tr = simulate({ ...p.input, hmpAware });
        for (let i = 0; i < tr.length; i++) {
          const st = tr[i]!;
          const m = st.marks ?? [];
          const prev = tr[i - 1]?.state;
          // A dispatch line is lit only when some core starts a (new) task this tick.
          const dispatched = ([0, 1] as const).some(
            (c) =>
              st.state.coreRunning[c] !== null &&
              (!prev || prev.coreRunning[c] !== st.state.coreRunning[c]),
          );
          if (m.includes('common-pop') || m.includes('percore-local'))
            expect(dispatched, `${p.id} t=${st.state.time}`).toBe(true);
          if (m.includes('hmp-big') || m.includes('hmp-little')) {
            expect(st.state.time, p.id).toBe(0);
            expect(hmpAware).toBe(true);
          }
          if (st.state.mode === 'hmp' && !st.state.done) {
            const busy = st.state.coreRunning.some((x) => x !== null);
            expect(m.includes('hmp-run'), `${p.id} t=${st.state.time}`).toBe(busy);
          }
        }
      }
    }
  });

  it('a balancing move says whether the moved process leaves a warm cache behind (S-cpu-scheduling-04)', () => {
    const trace = simulate(PRESETS.find((p) => p.id === 'mqms-pull')!.input);
    const moves = trace.filter((s) => s.narration.key.startsWith('step.pull'));
    expect(moves.length).toBeGreaterThan(0);
    for (const [i, s] of trace.entries()) {
      const key = s.narration.key;
      if (!key.startsWith('step.pull') && !key.startsWith('step.push')) continue;
      const { proc, from, to } = s.narration.params as { proc: string; from: number; to: number };
      expect(from).not.toBe(to);
      const before = i > 0 ? trace[i - 1]!.state.procs.find((p) => p.id === proc)!.lastCore : null;
      expect(key.endsWith('Hot')).toBe(before === from);
      expect(key.endsWith('Back')).toBe(before === to);
    }
    // t = 4: P1 used its quantum on CPU 0 and is pulled by CPU 1 with a warm cache left behind.
    const t4 = trace.find((s) => s.state.time === 4)!;
    expect(t4.narration).toMatchObject({
      key: 'step.pullHot',
      params: { proc: 'P1', from: 0, to: 1 },
    });
  });

  it('one migration is reported in the singular', () => {
    for (const p of PRESETS) {
      const end = simulate(p.input).at(-1)!;
      if (!/^step\.done/.test(end.narration.key)) continue;
      expect(end.narration.key, p.id).toBe(
        end.narration.params?.mig === 1 ? 'step.doneOne' : 'step.done',
      );
    }
  });
});

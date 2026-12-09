import { describe, expect, it } from 'vitest';
import { codeFor } from './code';
import { compareModes, LIMITS, metrics, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('hardware-multithreading engine', () => {
  it('hides stalls on memory-bound threads: smt <= fine <= coarse < single', () => {
    const preset = PRESETS.find((p) => p.id === 'memory-bound')!;
    const cmp = Object.fromEntries(compareModes(preset.input).map((x) => [x.mode, x.metrics]));

    expect(cmp.smt!.cycles).toBeLessThanOrEqual(cmp.fine!.cycles);
    expect(cmp.fine!.cycles).toBeLessThanOrEqual(cmp.coarse!.cycles);
    expect(cmp.coarse!.cycles).toBeLessThan(cmp.single!.cycles);
    expect(cmp.coarse!.flushCycles).toBeGreaterThan(0);
    expect(cmp.fine!.flushCycles).toBe(0);
  });

  it('achieves dual-issue cycles and higher IPC in SMT on compute-heavy workloads', () => {
    const preset = PRESETS.find((p) => p.id === 'compute-heavy')!;
    const cmp = Object.fromEntries(compareModes(preset.input).map((x) => [x.mode, x.metrics]));

    expect(cmp.smt!.dualIssueCycles).toBeGreaterThan(0);
    expect(cmp.smt!.ipc).toBeGreaterThan(cmp.fine!.ipc);
    expect(cmp.smt!.cycles).toBeLessThan(cmp.fine!.cycles);
  });

  it('a run that ends exactly on the last allowed cycle finishes instead of truncating', () => {
    const allM = Array<'M'>(LIMITS.maxOps).fill('M');
    const trace = simulate({ mode: 'single', ops0: allM, ops1: allM, stallLen: 5, switchCost: 1 });
    // 20 misses x (1 issue + 5 stall cycles) = 120 cycles = LIMITS.maxCycles.
    expect(trace.at(-1)!.state.done).toBe(true);
    expect(trace.at(-1)!.state.truncated).toBeFalsy();
    expect(metrics(trace).cycles).toBe(LIMITS.maxCycles);
  });

  it('flags a run stopped at the cycle limit so the view can mark its numbers (S-cpu-scheduling-06)', () => {
    const allM = Array<'M'>(LIMITS.maxOps).fill('M');
    const input = { mode: 'single' as const, ops0: allM, ops1: allM, stallLen: 6, switchCost: 1 };
    const m = metrics(simulate(input));
    expect(m.truncated).toBe(true);
    expect(m.cycles).toBe(LIMITS.maxCycles);
    const cmp = compareModes(input);
    expect(cmp.find((c) => c.mode === 'single')!.metrics.truncated).toBe(true);
    expect(cmp.find((c) => c.mode === 'smt')!.metrics.truncated).toBe(false);
    for (const p of PRESETS) expect(metrics(simulate(p.input)).truncated).toBe(false);
  });

  it('coarse C sketch: misses count down every cycle (also while flushing), using STALL_LEN', () => {
    const { code } = codeFor('coarse');
    expect(code).toContain('if (miss) cur->stall = STALL_LEN;');
    expect(code).not.toMatch(/stall = \d/);
    // The countdown runs after the cycle's action, never skipped by the flush branch's return.
    const body = code.slice(code.indexOf('int step_coarse'), code.indexOf('int main'));
    expect(body.match(/return/g)).toHaveLength(1);
    expect(body.indexOf('th[h].stall--')).toBeGreaterThan(body.indexOf('stall_cycles++'));
    // memory-bound preset (gcc-checked: the C program prints the same count).
    const m = metrics(simulate(PRESETS.find((p) => p.id === 'memory-bound')!.input));
    expect(m.cycles).toBe(18);
  });

  it('emits valid strings keys and code marks for every preset and handles limits safely', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const mode of ['single', 'coarse', 'fine', 'smt'] as const) {
        const trace = simulate({ ...p.input, mode });
        const code = codeFor(mode);
        for (const s of trace) {
          expect(keys.has(s.narration.key), s.narration.key).toBe(true);
          for (const m of s.marks ?? []) {
            expect(
              code.marks[m]?.length ?? 0,
              `${p.id}/${mode}: unknown mark ${m}`,
            ).toBeGreaterThan(0);
          }
        }
      }
    }

    const worst = simulate({
      mode: 'smt',
      ops0: Array(LIMITS.maxOps + 4).fill('M'),
      ops1: Array(LIMITS.maxOps + 4).fill('M'),
      stallLen: LIMITS.stallLen[1] * 2,
      switchCost: LIMITS.switchCost[1] * 2,
    });
    const m = metrics(worst);
    expect(m.cycles).toBeGreaterThan(0);
    expect(worst.at(-1)!.state.done).toBe(true);
  });

  it('Fix16 M-U07-01: coarse says when both threads wait, and the cards show this cycle’s stalls', () => {
    const mem = PRESETS.find((p) => p.id === 'memory-bound')!.input;
    const coarse = simulate({ ...mem, mode: 'coarse' });
    expect(coarse[5]!.narration.key).toBe('step.bothStall');
    expect(coarse[5]!.state.stallNow.every((n) => n > 0)).toBe(true);
    // the active thread already finished: the other one alone is named
    const asym = PRESETS.find((p) => p.id === 'asymmetric')!.input;
    for (const s of simulate({ ...asym, mode: 'coarse' }))
      if (s.narration.key === 'step.bothStall')
        expect(
          s.state.pc.every(
            (pc, h) => pc < [asym.ops0, asym.ops1][h]!.length || s.state.stallNow[h]! > 0,
          ),
        ).toBe(true);
    // in every mode, a thread the narration calls stalled has a stall on its card
    for (const p of PRESETS)
      for (const mode of ['single', 'coarse', 'fine', 'smt'] as const)
        for (const s of simulate({ ...p.input, mode })) {
          const { key, params } = s.narration;
          if (key === 'step.stall')
            expect(
              s.state.stallNow[Number(String(params!.h).slice(1))],
              `${p.id} ${mode} c${s.state.cycle}`,
            ).toBeGreaterThan(0);
          if (key === 'step.bothStall')
            expect(
              s.state.stallNow.every((n) => n > 0),
              `${p.id} ${mode} c${s.state.cycle}`,
            ).toBe(true);
          // the load issue says the stall starts next cycle: its card shows none yet
          if (key === 'step.memIssue') {
            const h = Number(String(params!.h).slice(1));
            expect(s.state.stallNow[h], `${p.id} ${mode} c${s.state.cycle}`).toBe(0);
          }
        }
  });
});

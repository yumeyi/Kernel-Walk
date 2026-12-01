import { describe, expect, it } from 'vitest';
import curriculumText from '../../../../docs/CURRICULUM.md?raw';
import {
  enumerateOutcomes,
  EXPECTED,
  INITIAL_COUNTER,
  LIMITS,
  simulate,
  type Action,
  type Mode,
  type ThreadId,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { code } from './code';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

const run = (order: ThreadId[], mode: Mode = 'race') =>
  simulate(
    order.map((thread) => ({ thread })),
    mode,
  );

describe('race-condition engine', () => {
  it('code listing and intro narration state the engine start value', () => {
    expect(code.code).toContain(`int counter = ${INITIAL_COUNTER};`);
    expect(strings.en['step.init']).toContain(`counter = ${INITIAL_COUNTER}.`);
    expect(strings['zh-TW']['step.init']).toContain(`counter = ${INITIAL_COUNTER}。`);
  });

  it('lesson text states the result of both mutex orders as the engine computes it', () => {
    // Regression: the text once claimed both serial orders give 5.
    const a = run([0, 0, 0, 0, 0, 1, 1, 1, 1, 1], 'mutex').at(-1)!.state.counter;
    const b = run([1, 1, 1, 1, 1, 0, 0, 0, 0, 0], 'mutex').at(-1)!.state.counter;
    expect(a).toBe(EXPECTED);
    expect(b).toBe(EXPECTED);
    expect(contentEn).toContain(`Both give ${EXPECTED}.`);
    expect(contentZh).toContain(`結果都是 ${EXPECTED}。`);
  });

  it('running the threads one after the other gives the correct value 7', () => {
    const trace = run([0, 0, 0, 1, 1, 1]);
    expect(trace.at(-1)!.state.counter).toBe(7);
    expect(trace.at(-1)!.state.correct).toBe(true);
  });

  it('lost update: both load before either stores', () => {
    // T1 loads 7, T2 loads 7, T1 computes 8, T2 computes 6, T1 stores 8, T2 stores 6
    expect(run([0, 1, 0, 1, 0, 1]).at(-1)!.state.counter).toBe(6);
    // ... T2 stores first, then T1 overwrites with 8
    expect(run([0, 1, 0, 1, 1, 0]).at(-1)!.state.counter).toBe(8);
    expect(run([0, 1, 0, 1, 1, 0]).at(-1)!.state.correct).toBe(false);
  });

  it('only 6, 7 and 8 are possible; 20 interleavings in total', () => {
    const { outcomes, total } = enumerateOutcomes('race');
    expect(total).toBe(20);
    expect(outcomes.map((o) => o.value)).toEqual([6, 7, 8]);
    expect(outcomes.reduce((a, o) => a + o.count, 0)).toBe(20);
    // only the two serial executions are correct; the other 18 overlap and lose an update
    expect(Object.fromEntries(outcomes.map((o) => [o.value, o.count]))).toEqual({
      6: 9,
      7: 2,
      8: 9,
    });
  });

  it('every example interleaving reproduces its outcome', () => {
    for (const mode of ['race', 'mutex'] as const) {
      for (const o of enumerateOutcomes(mode).outcomes) {
        expect(run(o.example, mode).at(-1)!.state.counter).toBe(o.value);
      }
    }
  });

  it('with a mutex every schedule yields 7', () => {
    const { outcomes, total } = enumerateOutcomes('mutex');
    expect(total).toBe(2);
    expect(outcomes.map((o) => o.value)).toEqual([7]);
  });

  it('a blocked thread cannot step; stepping a finished thread is a no-op', () => {
    const trace = run([0, 1], 'mutex'); // T1 locks, T2 tries to lock
    const s = trace.at(-1)!;
    expect(trace.at(-1)!.narration.key).toBe('step.blocked');
    expect(s.state.holder).toBe(0);
    expect(s.state.threads[1].pc).toBe(0);
    const done = run([0, 0, 0, 0, 0, 0], 'mutex');
    expect(done.at(-1)!.narration.key).toBe('step.done');
    expect(done.at(-1)!.state.holder).toBeNull();
  });

  it('respects LIMITS and never throws on arbitrary action sequences', () => {
    const huge: Action[] = Array.from({ length: LIMITS.maxActions * 3 }, (_, i) => ({
      thread: (i % 3 === 0 ? 1 : 0) as ThreadId,
    }));
    for (const mode of ['race', 'mutex'] as const) {
      expect(simulate(huge, mode)).toHaveLength(LIMITS.maxActions + 1);
    }
  });

  it('every preset replays to its documented result with valid strings and marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const trace = simulate(p.actions, p.mode);
      if (p.final !== undefined) expect(trace.at(-1)!.state.counter, p.id).toBe(p.final);
      for (const step of trace) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], m).toBeDefined();
      }
    }
  });

  it('Fix11: docs/CURRICULUM.md gives the outcomes the engine produces', () => {
    const line = curriculumText.split('\n').find((l) => l.includes('(race-condition)'))!;
    const n = INITIAL_COUNTER;
    expect(line).toContain(`得到 ${n - 1}／${n}／${n + 1}（初值 ${n}）`);
  });
});

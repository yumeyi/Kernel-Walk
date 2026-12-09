import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import { code, codeFor } from './code';
import {
  LIMITS,
  MODES,
  WORK,
  finishTime,
  normalizeQuantum,
  simulate,
  timerStopped,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { translate } from '@/i18n/locales';

describe('timer and CPU protection', () => {
  it('without a timer the infinite loop starves everyone and the OS never regains control', () => {
    const t = simulate('none', 2);
    const end = t.at(-1)!.state;
    expect(end.starved).toBe(true);
    expect(end.timeline.every((p) => p === 0)).toBe(true);
    expect(end.timeline).toHaveLength(LIMITS.maxTicks);
    expect(finishTime(t, 1)).toBeNull();
    expect(finishTime(t, 2)).toBeNull();
    // only the opening dispatch is the kernel's; once A runs it never gets the CPU back
    expect(t.slice(1).some((s) => s.state.os)).toBe(false);
  });
  it('the OS indicator is on exactly while the kernel handles a trap, an exit or a switch', () => {
    for (const mode of ['timer', 'hack'] as const) {
      for (const s of simulate(mode, 2)) {
        const k = s.narration.key;
        if (k === 'tick.run') expect(s.state.os).toBe(false);
        if (k.startsWith('irq.') || k.startsWith('exit.')) expect(s.state.os).toBe(true);
      }
    }
  });
  it('with a timer B and C finish despite the loop, and A never runs more than a quantum at a time', () => {
    for (const q of [1, 2, 3, 6]) {
      const t = simulate('timer', q);
      expect(finishTime(t, 1), `q=${q}`).not.toBeNull();
      expect(finishTime(t, 2), `q=${q}`).not.toBeNull();
      let run = 0;
      let prev = -1;
      for (const p of t.at(-1)!.state.timeline) {
        run = p === prev ? run + 1 : 1;
        prev = p;
        expect(run).toBeLessThanOrEqual(q);
      }
    }
  });
  it('a smaller quantum lets B finish sooner than a larger one (A hogs less)', () => {
    expect(finishTime(simulate('timer', 1), 1)!).toBeLessThanOrEqual(
      finishTime(simulate('timer', 6), 1)!,
    );
  });
  it('trying to disable the timer faults: A is killed before it runs, B and C still finish', () => {
    const t = simulate('hack', 2);
    expect(t.at(-1)!.state.alive[0]).toBe(false);
    expect(t.at(-1)!.state.timeline.includes(0)).toBe(false);
    expect(finishTime(t, 1)).toBe(5); // B B C C B …
    expect(finishTime(t, 2)).toBe(7);
  });
  it('in hack mode the last surviving process exits cleanly without reviving dead A or over-running C', () => {
    for (const q of [1, 2, 3, 6]) {
      const t = simulate('hack', q);
      expect(t.at(-1)!.state.timeline, `q=${q}`).toHaveLength(WORK[1] + WORK[2]);
      for (const step of t) {
        expect(step.state.remaining[1]).toBeGreaterThanOrEqual(0);
        expect(step.state.remaining[2]).toBeGreaterThanOrEqual(0);
        if (step.narration.key === 'exit.switch') {
          expect(step.narration.params!.to).not.toBe('A');
        }
      }
      const lastExit = t.find((s) => s.narration.key === 'exit.last');
      expect(lastExit, `q=${q}`).toBeDefined();
      expect(lastExit!.state.running).toBeNull();
      expect(lastExit!.state.os).toBe(true);
      expect(lastExit!.state.alive).toEqual([false, false, false]);
      expect(lastExit!.state.counter).not.toBeNull();
    }
  });
  it('is bounded and robust to bad quantum input', () => {
    for (const m of MODES)
      for (const q of [NaN, -3, 0, 999, Infinity]) {
        const t = simulate(m, q);
        expect(t.length).toBeLessThan(200);
        expect(t.at(-1)!.state.timeline.length).toBeLessThanOrEqual(LIMITS.maxTicks);
      }
    expect(normalizeQuantum(99)).toBe(LIMITS.maxQuantum);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const q of [1, 3])
        for (const step of simulate(p.id, q)) {
          expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        }
  });
  it('a timer interrupt that keeps the same process highlights the timer reload in the else branch', () => {
    const steps = simulate('hack', 3).filter((st) => st.narration.key === 'irq.same');
    expect(steps.length).toBeGreaterThan(0);
    for (const st of steps) expect(st.marks).toContain('irq-same');
  });
});

describe('timer-protection highlighted lines', () => {
  const all = MODES.flatMap((m) =>
    Array.from({ length: LIMITS.maxQuantum }, (_, i) => ({ m, q: i + 1, t: simulate(m, i + 1) })),
  );
  it('a tick highlights the code of the process that runs: A loops, B and C do finite work', () => {
    for (const { m, q, t } of all)
      for (const st of t)
        if (st.narration.key === 'tick.run')
          expect(st.marks, `${m} q=${q} t=${st.state.timeline.length}`).toEqual([
            st.narration.params!.proc === 'A' ? 'run' : 'work',
          ]);
    // once A is killed its infinite loop never lights up again
    for (const { t } of all.filter((x) => x.m === 'hack'))
      expect(t.some((st) => st.marks?.includes('run'))).toBe(false);
  });
  it('every step that reloads the timer highlights a write_timer_register line', () => {
    for (const { m, q, t } of all)
      t.forEach((st, i) => {
        const prev = t[i - 1]?.state.counter;
        if (i > 0 && st.state.counter !== null && prev !== null && st.state.counter > prev!)
          expect(
            st.marks?.some((k) => k === 'load' || k === 'irq-same'),
            `${m} q=${q} #${i} ${st.narration.key}`,
          ).toBe(true);
      });
  });
  it('the last exit takes the idle path, not a dispatch', () => {
    const last = simulate('hack', 2).find((st) => st.narration.key === 'exit.last')!;
    expect(last.marks).toEqual(['exit', 'idle']);
    const sw = simulate('timer', 2).find((st) => st.narration.key === 'exit.switch')!;
    expect(sw.marks).toEqual(['exit', 'load', 'exit-switch']);
  });
  it('the quantum box uses the same word in both languages (quantum = 時間配額)', () => {
    expect(strings.en['in.quantum']).toMatch(/^Quantum/);
    expect(strings['zh-TW']['in.quantum']).toMatch(/^時間配額/);
  });
});

describe('timer-protection lesson text', () => {
  it('conventions name the disable-attempt system by its UI label, not the mode id', () => {
    expect(conventionsEn).toContain(`“${strings.en['mode.hack']}”`);
    expect(conventionsZh).toContain(`「${strings['zh-TW']['mode.hack']}」`);
    expect(conventionsEn + conventionsZh).not.toContain('`hack`');
  });

  it('zh-TW gives time slice and quantum two different terms', () => {
    // Regression: "時間配額（time quantum）或 quantum" repeated one term.
    expect(contentZh).toContain('**時間片**（time slice）或**時間配額**（quantum，見');
  });
  it('the timer opening step says "every tick" for a quantum of 1, not "1 tick(s)"', () => {
    const one = simulate('timer', 1)[0]!.narration;
    expect(translate(strings.en, one.key, one.params)).toContain('every tick it raises');
    const two = simulate('timer', 2)[0]!.narration;
    expect(translate(strings.en, two.key, two.params)).toContain('every 2 ticks');
    expect(translate(strings['zh-TW'], two.key, two.params)).toContain('每 2 個 tick');
  });
});

describe('timer-protection Fix16', () => {
  it('L-U02-02: the listing shows the quantum from the Quantum box', () => {
    for (let q = 1; q <= LIMITS.maxQuantum; q++) {
      expect(codeFor(q).code).toContain(`#define QUANTUM_TICKS ${q}\n`);
      // the marks do not move with the number
      expect(codeFor(q).marks).toEqual(code.marks);
      for (const m of MODES)
        for (const st of simulate(m, q))
          for (const k of st.marks ?? [])
            expect(codeFor(q).marks[k], `${m} q=${q} ${k}`).toBeDefined();
    }
    expect(code.code).toContain('#define QUANTUM_TICKS 2\n');
  });

  it('S-U02-01: killing A lights the dispatch that fault_handler() makes', () => {
    const kill = simulate('hack', 2).find((s) => s.narration.key === 'hack.kill')!;
    expect(kill.marks).toEqual(['kill', 'kill-switch', 'load']);
    expect(code.code.split('\n')[code.marks['kill-switch']![0]! - 1]).toContain('dispatch(');
  });

  it('L-U02-03: after the last exit the counter shows as stopped, not as the value it was left at', () => {
    for (const m of MODES)
      for (let q = 1; q <= LIMITS.maxQuantum; q++)
        for (const st of simulate(m, q))
          expect(timerStopped(st.state), `${m} q=${q} ${st.narration.key}`).toBe(
            m === 'hack' && st.state.alive.every((a) => !a),
          );
    // q = 1, 2, 4 left it at 0
    for (const q of [1, 2, 4]) {
      const last = simulate('hack', q).find((s) => s.narration.key === 'exit.last')!;
      expect(last.state.counter, `q=${q}`).toBe(0);
      expect(timerStopped(last.state), `q=${q}`).toBe(true);
    }
  });

  it('L-U02-03: an exit on the tick the timer reaches zero draws no interrupt; the next dispatch reloads it (conventions)', () => {
    expect(conventionsEn).toContain('no separate timer interrupt is drawn');
    expect(conventionsZh).toContain('不另外畫計時器中斷');
    let seen = 0;
    for (const m of ['timer', 'hack'] as const)
      for (let q = 1; q <= LIMITS.maxQuantum; q++) {
        const t = simulate(m, q);
        t.forEach((st, i) => {
          const prev = t[i - 1];
          if (!prev || prev.narration.key !== 'tick.run' || prev.state.counter !== 0) return;
          if (!st.narration.key.startsWith('exit.')) return;
          seen++;
          expect(st.marks, `${m} q=${q}`).not.toContain('irq');
          if (st.narration.key === 'exit.switch') expect(st.state.counter, `${m} q=${q}`).toBe(q);
          else expect(timerStopped(st.state), `${m} q=${q}`).toBe(true);
        });
      }
    expect(seen).toBeGreaterThan(0);
  });
});

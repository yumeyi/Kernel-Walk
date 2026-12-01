import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { simulate, TASKS } from './engine';

const ticks = (scenario: 'inversion' | 'starvation', fix: boolean, name: string) => {
  const i = TASKS[scenario].findIndex((d) => d.name === name);
  const last = simulate(scenario, fix).at(-1)!.state;
  return {
    run: last.history.flatMap((row, t) => (row[i] === 'run' ? [t] : [])),
    blocked: last.history.flatMap((row, t) => (row[i] === 'blocked' ? [t] : [])),
    finished: last.finished[i],
  };
};

describe('liveness: the quiz numbers match the engine', () => {
  it('quiz 2, inversion without inheritance: M runs 3–8, L tick 9 and unlocks at 10, H ends at 12', () => {
    quoted('synchronization/liveness/quiz.ts', 'ticks 3–8');
    quoted('synchronization/liveness/quiz.ts', 'tick 9');
    quoted('synchronization/liveness/quiz.ts', 'time 10');
    quoted('synchronization/liveness/quiz.ts', 'ticks 10');
    quoted('synchronization/liveness/quiz.ts', '第 3–8 個 tick');
    quoted('synchronization/liveness/quiz.ts', '時間 9');
    quoted('synchronization/liveness/quiz.ts', '第 9 個 tick');
    quoted('synchronization/liveness/quiz.ts', '時間 10');
    const h = ticks('inversion', false, 'H');
    const m = ticks('inversion', false, 'M');
    const l = ticks('inversion', false, 'L');
    expect(h.blocked[0]).toBe(2);
    expect(m.run).toEqual([3, 4, 5, 6, 7, 8]);
    expect(m.finished).toBe(9);
    expect(l.run).toContain(9);
    // state.t counts finished ticks: the step for tick 10 (t = 11) unlocks at its start, time 10
    const tick10 = simulate('inversion', false).find((s) => s.state.t === 11)!.state;
    expect(tick10.events.map((e) => e.key)).toContain('ev.unlock');
    expect(h.run.filter((t) => t >= 10)).toEqual([10, 11]);
    expect(h.finished).toBe(12);
  });

  it('quiz, starvation: L first runs at tick 12; with aging it passes the others at tick 8', () => {
    quoted('synchronization/liveness/quiz.ts', 'tick 12');
    quoted('synchronization/liveness/quiz.ts', 'tick 8');
    quoted('synchronization/liveness/quiz.ts', '第 12 個 tick');
    quoted('synchronization/liveness/quiz.ts', '第 8 個 tick');
    expect(ticks('starvation', false, 'L').run[0]).toBe(12);
    const li = TASKS.starvation.findIndex((d) => d.name === 'L');
    const at8 = simulate('starvation', true).find((s) => s.state.t === 8)!.state;
    const others = at8.priority.filter((_, i) => i !== li && at8.finished[i] === null);
    expect(at8.priority[li]).toBeGreaterThan(Math.max(...others));
  });
});

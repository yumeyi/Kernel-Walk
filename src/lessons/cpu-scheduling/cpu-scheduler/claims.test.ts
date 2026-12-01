import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { metrics, simulate } from './engine';
import { PRESETS } from './presets';
import quiz from './quiz';

describe('cpu-scheduler: the quiz numbers match the engine', () => {
  it('quiz 2: the RR preset has all three arrive at time 0, and the average wait is the answer', () => {
    quoted('cpu-scheduling/cpu-scheduler/quiz.ts', 'time 0');
    quoted('cpu-scheduling/cpu-scheduler/quiz.ts', '時間 0');
    const rr = PRESETS.find((p) => p.id === 'rr')!.input;
    expect(rr.processes.map((p) => [p.arrival, p.burst])).toEqual([
      [0, 24],
      [0, 3],
      [0, 3],
    ]);
    const m = metrics(simulate(rr));
    expect(m.perProcess.map((p) => p.waiting)).toEqual([6, 4, 7]);
    const q = quiz[1]!;
    expect(q.kind === 'number' && Math.abs(m.avgWaiting - q.answer)).toBeLessThanOrEqual(0.01);
    // quiz 3: with every process ready at time 0, SJF gives the smallest average wait
    const avg = (algorithm: 'fcfs' | 'sjf' | 'rr') =>
      metrics(simulate({ ...rr, config: { ...rr.config, algorithm } })).avgWaiting;
    expect(avg('sjf')).toBeLessThan(Math.min(avg('fcfs'), avg('rr')));
  });
});

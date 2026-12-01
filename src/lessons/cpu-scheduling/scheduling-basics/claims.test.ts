import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { timelineMetrics } from './model';
import quiz from './quiz';

const answer = (i: number) => {
  const q = quiz[i]!;
  return q.kind === 'number' ? q.answer : NaN;
};

describe('scheduling-basics: the quiz numbers match the model', () => {
  it('arrives at t = 1, first runs at t = 4: waiting and response are the answers', () => {
    quoted('cpu-scheduling/scheduling-basics/quiz.ts', 't = 1');
    quoted('cpu-scheduling/scheduling-basics/quiz.ts', 't = 4');
    const m = timelineMetrics(1, [
      { kind: 'ready', start: 1, end: 4 },
      { kind: 'run', start: 4, end: 7 },
      { kind: 'ready', start: 7, end: 9 },
      { kind: 'run', start: 9, end: 11 },
    ]);
    const waitingQ = quiz.findIndex((q) => /waiting time\?/.test(q.prompt.en));
    const responseQ = quiz.findIndex((q) => /response time\?/.test(q.prompt.en));
    expect(m.waiting).toBe(answer(waitingQ));
    expect(m.response).toBe(answer(responseQ));
    expect([m.turnaround, m.burst, m.firstRun]).toEqual([10, 5, 4]);
  });
});

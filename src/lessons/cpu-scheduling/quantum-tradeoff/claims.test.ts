import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { runRR } from './engine';
import quiz from './quiz';

const answer = (i: number) => {
  const q = quiz[i]!;
  return q.kind === 'number' ? q.answer : NaN;
};

describe('quantum-tradeoff: the quiz numbers match the engine', () => {
  it('every process arrives at time 0; turnaround at q = 5 and switches at q = 4 are the answers', () => {
    quoted('cpu-scheduling/quantum-tradeoff/quiz.ts', 'time 0');
    quoted('cpu-scheduling/quantum-tradeoff/quiz.ts', '時間 0');
    const q5 = runRR([5, 2, 8, 3], 5, 0);
    expect(q5.perProcess.map((p) => p.completion)).toEqual([5, 7, 18, 15]);
    expect(q5.avgTurnaround).toBe(answer(quiz.findIndex((q) => /`q = 5`/.test(q.prompt.en))));
    const q4 = runRR([24, 3, 3], 4, 0);
    expect(q4.switches).toBe(
      answer(quiz.findIndex((q) => /context switches occur/.test(q.prompt.en))),
    );
  });
});

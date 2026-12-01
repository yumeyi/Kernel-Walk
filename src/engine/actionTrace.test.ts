import { describe, expect, it } from 'vitest';
import { buildActionTrace } from './actionTrace';

describe('buildActionTrace', () => {
  it('builds a deterministic trace starting from initial state and reducing each action', () => {
    const trace = buildActionTrace(
      { state: { n: 0 }, narration: { key: 'init' }, marks: ['init'] },
      [2, 5, -3],
      (s, delta) => ({
        state: { n: s.n + delta },
        narration: { key: 'add', params: { delta } },
        marks: ['add'],
      }),
    );
    expect(trace).toHaveLength(4);
    expect(trace.map((s) => s.state.n)).toEqual([0, 2, 7, 4]);
    expect(trace[0]!.narration.key).toBe('init');
    expect(trace[2]!.narration.params).toEqual({ delta: 5 });
  });
});

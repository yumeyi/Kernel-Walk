import { describe, expect, it } from 'vitest';
import type { Trace } from '@/engine/trace';
import { changed, delta, prevState } from './delta';

const trace: Trace<{ x: number }> = [0, 1, 1].map((x) => ({
  state: { x },
  narration: { key: 'k', params: {} },
  marks: [],
}));

describe('delta helpers', () => {
  it('has no previous state on the first step', () => {
    expect(prevState(trace, 0)).toBeUndefined();
    expect(prevState(trace, 2)).toEqual({ x: 1 });
  });

  it('reports a change only against an existing previous step', () => {
    const at = (i: number) => changed(prevState(trace, i), trace[i]!.state, (s) => s.x);
    expect([at(0), at(1), at(2)]).toEqual([false, true, false]);
  });

  it('maps to the outline class', () => {
    expect(delta(true)).toBe('delta');
    expect(delta(false)).toBe('');
  });
});

import { describe, expect, it } from 'vitest';
import { createSems, semSignal, semWait } from './semaphore';

describe('semaphore helpers', () => {
  it('a negative value counts sleepers and signal wakes them in FIFO order', () => {
    let s = createSems({ x: 1 });
    let r = semWait(s, 'x', 0);
    expect(r.blocked).toBe(false);
    s = r.set;
    r = semWait(s, 'x', 1);
    expect(r.blocked).toBe(true);
    s = r.set;
    r = semWait(s, 'x', 2);
    s = r.set;
    expect(s.values.x).toBe(-2);
    expect(s.queues.x).toEqual([1, 2]);
    const a = semSignal(s, 'x');
    expect(a.woken).toBe(1);
    expect(a.set.values.x).toBe(-1);
    const b = semSignal(a.set, 'x');
    expect(b.woken).toBe(2);
    const c = semSignal(b.set, 'x');
    expect(c.woken).toBeNull();
    expect(c.set.values.x).toBe(1);
  });

  it('does not mutate its input', () => {
    const s = createSems({ x: 0 });
    semWait(s, 'x', 0);
    expect(s.values.x).toBe(0);
    expect(s.queues.x).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, capacity, isFull, items, normalizeSize, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const p: Action = { kind: 'produce' };
const c: Action = { kind: 'consume' };
const run = (a: Action[], mode: 'inout' | 'count' = 'inout', size = 5) =>
  simulate(a, mode, size).at(-1)!;

describe('shared-memory ring buffer', () => {
  it('with in/out only, a buffer of B slots holds at most B − 1 items', () => {
    for (const b of [3, 5, 8]) {
      const t = run(
        Array.from({ length: b + 2 }, () => p),
        'inout',
        b,
      );
      expect(items(t.state)).toBe(b - 1);
      expect(t.narration.key).toBe('no.fullInOut');
      expect(capacity('inout', b)).toBe(b - 1);
    }
  });
  it('with a counter all B slots can be used', () => {
    const t = run(
      Array.from({ length: 7 }, () => p),
      'count',
      5,
    );
    expect(items(t.state)).toBe(5);
    expect(t.state.count).toBe(5);
    expect(t.narration.key).toBe('no.fullCount');
  });
  it('each mode highlights the produce/consume of its own C variant', () => {
    const seq = [p, p, p, p, p, c, c, p];
    for (const mode of ['inout', 'count'] as const) {
      const own = mode === 'inout' ? ['produce', 'consume'] : ['produce-count', 'consume-count'];
      const other = mode === 'inout' ? ['produce-count', 'consume-count'] : ['produce', 'consume'];
      for (const s of simulate(seq, mode, 5)) {
        for (const m of other) expect(s.marks ?? [], mode).not.toContain(m);
        if (s.narration.key === 'ok.produce') expect(s.marks).toEqual([own[0]]);
        if (s.narration.key === 'ok.consume') expect(s.marks).toEqual([own[1]]);
      }
    }
    // The count variant's lines are real code, not a comment.
    for (const m of ['produce-count', 'consume-count', 'full-count', 'empty-count']) {
      for (const line of code.marks[m]!) {
        expect(code.code.split('\n')[line - 1]!).not.toMatch(/^\s*(\/\*|\* )/);
      }
    }
  });
  it('items come out in FIFO order, including after the indexes wrap around', () => {
    const acts: Action[] = [p, p, p, c, c, p, p, p, c, c, c, c];
    const t = run(acts);
    expect(t.state.consumed).toEqual([1, 2, 3, 4, 5, 6]);
    expect(items(t.state)).toBe(0);
    expect(t.state.in).toBe(t.state.out);
  });
  it('consuming from an empty buffer is refused without changing anything', () => {
    const t = run([c]);
    expect(t.narration.key).toBe('no.empty');
    expect(t.state.out).toBe(0);
    const tc = run([c], 'count');
    expect(tc.narration.key).toBe('no.emptyCount');
    expect(tc.state.count).toBe(0);
  });
  it('invariants hold for random action sequences: count matches the slots, indexes stay in range, never overfull', () => {
    let seed = 5;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (const mode of ['inout', 'count'] as const)
      for (let r = 0; r < 30; r++) {
        const acts: Action[] = Array.from({ length: LIMITS.maxActions + 5 }, () =>
          rnd() < 0.5 ? p : c,
        );
        let last = 0;
        for (const step of simulate(acts, mode, 6)) {
          const s = step.state;
          expect(items(s)).toBe(s.count);
          expect(s.in).toBeLessThan(s.size);
          expect(s.out).toBeLessThan(s.size);
          expect(items(s)).toBeLessThanOrEqual(capacity(mode, s.size));
          expect(isFull(s) === (items(s) === capacity(mode, s.size))).toBe(true);
          for (const v of s.consumed.slice(last)) expect(v).toBe(s.consumed.indexOf(v) + 1);
          last = s.consumed.length;
        }
      }
  });
  it('normalizes the size and every preset step emits valid strings keys and code marks', () => {
    expect(normalizeSize(1)).toBe(LIMITS.minSize);
    expect(normalizeSize(99)).toBe(LIMITS.maxSize);
    expect(normalizeSize(NaN)).toBe(5);
    const keys = new Set(Object.keys(strings.en));
    for (const pr of PRESETS)
      for (const step of simulate(pr.actions, pr.mode, pr.size)) {
        expect(keys.has(step.narration.key), `${pr.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${pr.id}:${m}`).toBeDefined();
      }
  });
});

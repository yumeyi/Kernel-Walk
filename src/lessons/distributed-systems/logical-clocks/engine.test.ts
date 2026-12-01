import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, concurrent, happenedBefore, simulate, type Input } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const final = (i: Input) => simulate(i).at(-2)!.state; // the last step before the summary has every event placed
const by = (i: Input) => Object.fromEntries(final(i).placed.map((e) => [e.id, e]));
const preset = (id: string) => PRESETS.find((p) => p.id === id)!.input;

describe('logical clocks', () => {
  it('Lamport rule: send increments, receive takes max + 1', () => {
    const e = by(preset('chain'));
    expect([e.a!.L, e.b!.L, e.c!.L, e.d!.L, e.e!.L]).toEqual([1, 2, 3, 4, 5]);
  });

  it('a slow process jumps ahead when it receives a message with a larger timestamp', () => {
    const e = by(preset('catchup'));
    expect(e.d!.L).toBe(4);
    expect(e.e!.L).toBe(1);
    expect(e.f!.L).toBe(5); // max(1, 4) + 1
    expect(e.h!.L).toBe(6);
    expect(e.i!.L).toBe(7); // max(1, 6) + 1
  });

  it('happened-before implies a smaller Lamport timestamp, for every pair in every preset', () => {
    for (const p of PRESETS) {
      const ev = final(p.input).placed;
      for (const a of ev)
        for (const b of ev) if (happenedBefore(a, b)) expect(a.L).toBeLessThan(b.L);
    }
  });

  it('the converse is false: concurrent events can have different timestamps', () => {
    const e = by(preset('concurrent'));
    // P1: a1 b2(send) c3; P2: d1 e3(recv) f4. c and e are concurrent, yet L(c) = L(e); d and b are concurrent but ordered.
    expect(concurrent(e.d!, e.b!)).toBe(true);
    expect(e.d!.L).toBeLessThan(e.b!.L);
    expect(concurrent(e.c!, e.e!)).toBe(true);
    expect(happenedBefore(e.b!, e.e!)).toBe(true);
    expect(happenedBefore(e.a!, e.f!)).toBe(true);
    expect(concurrent(e.c!, e.f!)).toBe(true);
  });

  it('vector clocks capture the causal order exactly: a → b iff V(a) < V(b)', () => {
    const e = by(preset('chain'));
    expect(happenedBefore(e.a!, e.e!)).toBe(true);
    expect(happenedBefore(e.e!, e.a!)).toBe(false);
    const ev = final(preset('chain')).placed;
    expect(
      ev.every((a) => ev.every((b) => a === b || happenedBefore(a, b) || happenedBefore(b, a))),
    ).toBe(true); // a chain: no concurrency
  });

  it('the summary orders events by (L, process id) and counts concurrent pairs', () => {
    const last = simulate(preset('concurrent')).at(-1)!.state;
    expect(last.order).toEqual(['a', 'd', 'b', 'c', 'e', 'f']);
    expect(last.concurrentPairs).toBeGreaterThan(0);
    expect(last.misleadingPairs).toBeGreaterThan(0);
    expect(simulate(preset('chain')).at(-1)!.state.concurrentPairs).toBe(0);
  });

  it('tolerates a receive without a matching send, unknown processes and too many events', () => {
    const t = simulate({
      processes: 2,
      events: [
        { id: 'x', p: 0, kind: 'recv', msg: 'nope' },
        { id: 'y', p: 9, kind: 'local' },
      ],
    });
    expect(t.at(-2)!.state.placed.map((e) => e.id)).toEqual(['x']);
    expect(t.some((s) => s.narration.key === 'step.recvMissing')).toBe(true);
    const many = simulate({
      processes: 9,
      events: Array.from({ length: 99 }, (_, i) => ({
        id: `e${i}`,
        p: i % 4,
        kind: 'local' as const,
      })),
    });
    expect(many.at(-1)!.state.placed).toHaveLength(LIMITS.maxEvents);
    expect(many.at(-1)!.state.processes).toBe(LIMITS.maxProcesses);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('a run with no concurrent events has its own summary, not “0 pair(s)”', () => {
    const chain = PRESETS.find((p) => p.id === 'chain')!;
    const end = simulate(chain.input).at(-1)!;
    expect(end.narration.params?.conc).toBe(0);
    expect(end.narration.key).toBe('step.summaryNone');
    expect(strings.en['step.summary']).not.toContain('(s)');
  });
  it('Fix6: the (L, pid) total order is not written with the happened-before arrow', () => {
    for (const p of PRESETS) {
      const steps = simulate(p.input);
      const end = steps[steps.length - 1]!;
      // a list param is joined with the locale's list separator
      expect(end.narration.params?.order).toEqual(end.state.order);
    }
  });
});

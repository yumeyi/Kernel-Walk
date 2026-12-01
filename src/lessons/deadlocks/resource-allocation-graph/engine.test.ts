import { describe, expect, it } from 'vitest';
import {
  available,
  edges,
  emptyMatrix,
  cycleSingleInstance,
  findCycles,
  LIMITS,
  normalize,
  reduce,
  simulate,
  verdictOf,
  type Graph,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

/** Build a graph from request / assignment lists of [process, resource] (0-based) pairs. */
function graph(
  instances: number[],
  processes: number,
  requests: [number, number][],
  assigns: [number, number][],
): Graph {
  const request = emptyMatrix(processes, instances.length);
  const assign = emptyMatrix(processes, instances.length);
  for (const [p, r] of requests) request[p]![r]!++;
  for (const [p, r] of assigns) assign[p]![r]!++;
  return { instances, processes, request, assign };
}

describe('resource-allocation-graph engine', () => {
  it('two processes, two single-instance resources: crossed requests deadlock', () => {
    // P1 holds R1 wants R2; P2 holds R2 wants R1
    const g = graph(
      [1, 1],
      2,
      [
        [0, 1],
        [1, 0],
      ],
      [
        [0, 0],
        [1, 1],
      ],
    );
    expect(findCycles(g).cycles).toHaveLength(1);
    expect(findCycles(g).cycles[0]).toEqual(['P1', 'R2', 'P2', 'R1']);
    expect(verdictOf(g)).toBe('deadlock');
    expect(reduce(g).stuck).toEqual([0, 1]);
    expect(available(g)).toEqual([0, 0]);
  });

  it('no cycle means no deadlock', () => {
    const g = graph([1, 1], 2, [[0, 1]], [[1, 1]]); // P1 waits for R2, held by P2, which waits for nothing
    expect(findCycles(g).cycles).toHaveLength(0);
    expect(verdictOf(g)).toBe('no-cycle');
    expect(reduce(g).order).toEqual([1, 0]); // P2 finishes first, then P1
  });
  it('the no-cycle verdict highlights return NO_DEADLOCK, a cycle verdict the reduction result', () => {
    const none = simulate(graph([1, 1], 2, [[0, 1]], [[1, 1]]));
    expect(none.at(-1)!.marks).toEqual(['verdict-none']);
    expect(codeFor().code.split('\n')[codeFor().marks['verdict-none']![0]! - 1]).toContain(
      'NO_DEADLOCK',
    );
    const dl = simulate(
      graph(
        [1, 1],
        2,
        [
          [0, 1],
          [1, 0],
        ],
        [
          [0, 0],
          [1, 1],
        ],
      ),
    );
    expect(dl.at(-1)!.marks).toEqual(['verdict']);
    expect(dl[0]!.narration.key).toBe('start.cycleSingleOne');
    for (const v of Object.values(strings.en)) expect(v).not.toContain('(s)');
  });

  it('a cycle with several instances is not necessarily a deadlock (textbook example)', () => {
    // R1 has two instances held by P1 and P3, R2 has two instances held by P2 and P4;
    // P1 wants R2, P2 wants R1: a cycle P1→R2→P2→R1→P1, but P3 and P4 are not waiting and will release.
    const g = graph(
      [2, 2],
      4,
      [
        [0, 1],
        [1, 0],
      ],
      [
        [0, 0],
        [2, 0],
        [1, 1],
        [3, 1],
      ],
    );
    expect(findCycles(g).cycles.length).toBeGreaterThan(0);
    expect(verdictOf(g)).toBe('cycle-safe');
    expect(reduce(g).stuck).toEqual([]);
    // take away the free helpers: now they both want more, and the cycle becomes a deadlock
    const dead = graph(
      [2, 2],
      4,
      [
        [0, 1],
        [1, 0],
        [2, 1],
        [3, 0],
      ],
      [
        [0, 0],
        [2, 0],
        [1, 1],
        [3, 1],
      ],
    );
    expect(verdictOf(dead)).toBe('deadlock');
    expect(reduce(dead).stuck).toEqual([0, 1, 2, 3]);
  });

  it('the trace reduces processes in order and ends with a verdict', () => {
    const g = graph(
      [2, 2],
      4,
      [
        [0, 1],
        [1, 0],
      ],
      [
        [0, 0],
        [2, 0],
        [1, 1],
        [3, 1],
      ],
    );
    const t = simulate(g);
    expect(t.at(-1)!.state.verdict).toBe('cycle-safe');
    expect(t.at(-1)!.state.finished.every(Boolean)).toBe(true);
    expect(t.length).toBe(1 + 4 + 1);
    // free instances only ever grow while processes finish
    for (let i = 1; i < t.length; i++) {
      t[i]!.state.available.forEach((a, r) =>
        expect(a).toBeGreaterThanOrEqual(t[i - 1]!.state.available[r]!),
      );
    }
  });

  it('edges report multiplicities; normalize clamps and drops over-assignments', () => {
    const g = graph(
      [1, 2],
      2,
      [
        [0, 1],
        [0, 1],
      ],
      [[1, 1]],
    );
    expect(edges(g).find((e) => e.kind === 'request')!.count).toBe(2);
    const n = normalize({
      instances: [1, 99, 1, 1, 1, 1],
      processes: 99,
      request: [[9]],
      assign: [
        [5, 5],
        [5, 5],
      ],
    });
    expect(n.instances).toHaveLength(LIMITS.maxResources);
    expect(n.instances[1]).toBe(LIMITS.maxInstances);
    expect(n.processes).toBe(LIMITS.maxProcesses);
    for (let r = 0; r < n.instances.length; r++) {
      const held = n.assign.reduce((a, row) => a + row[r]!, 0);
      expect(held).toBeLessThanOrEqual(n.instances[r]!);
    }
    expect(() => simulate({ instances: [], processes: 0, request: [], assign: [] })).not.toThrow();
  });

  it('presets give the documented verdicts and valid strings / marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const t = simulate(p.graph);
      expect(t.at(-1)!.state.verdict, p.id).toBe(p.verdict);
      for (const step of t) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(codeFor().marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });

  // M-deadlocks-01: a multi-instance resource off the cycle made the start step say “proves nothing”
  it('judges a cycle by the instances of the resources on it, not of the whole graph', () => {
    const g = {
      instances: [1, 1, 3],
      processes: 2,
      request: [
        [0, 1, 0],
        [1, 0, 0],
      ],
      assign: [
        [1, 0, 0],
        [0, 1, 0],
      ],
    };
    const cyc = findCycles(g).cycles;
    expect(cyc).toHaveLength(1);
    expect(cycleSingleInstance(g, cyc)).toBe(true);
    const t = simulate(g);
    expect(t[0]!.narration.key).toBe('start.cycleSingleOne');
    expect(t.at(-1)!.state.verdict).toBe('deadlock');
    // the same cycle through a resource with two instances proves nothing
    const multi = { ...g, instances: [2, 1, 3] };
    expect(cycleSingleInstance(multi, findCycles(multi).cycles)).toBe(false);
  });

  // L-deadlocks-03: “Nobody else can finish” when nobody had finished at all
  it('says no process can finish when the deadlock is there from the start', () => {
    for (const p of PRESETS) {
      const t = simulate(p.graph);
      const end = t.at(-1)!;
      if (end.state.verdict !== 'deadlock') continue;
      expect(end.narration.key, p.id).toBe(
        end.state.order.length === 0 ? 'end.deadlockNone' : 'end.deadlock',
      );
    }
    expect(simulate(PRESETS.find((p) => p.id === 'deadlock')!.graph).at(-1)!.narration.key).toBe(
      'end.deadlockNone',
    );
  });
});

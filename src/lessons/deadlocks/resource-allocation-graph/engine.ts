import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Resource-allocation graph (RAG). Nodes: processes P1…Pn and resource types R1…Rm, each with a
 * number of identical instances. A request edge P → R means P waits for an instance of R; an
 * assignment edge R → P means an instance of R is held by P (with a multiplicity when P holds or
 * wants several instances).
 *  - No cycle ⇒ no deadlock.
 *  - A cycle whose resources all have one instance ⇒ deadlock (other resources do not matter).
 *  - Every cycle passes through a resource with several instances ⇒ only *possible* deadlock. The graph-reduction algorithm decides:
 *    repeatedly pick a process whose outstanding requests can all be granted from the free
 *    instances, let it finish and release what it holds. Whoever remains is deadlocked.
 */

export const LIMITS = {
  maxProcesses: 5,
  maxResources: 4,
  maxInstances: 3,
  maxEdgeCount: 3,
} as const;

export interface Graph {
  /** Instances of each resource type. */
  instances: number[];
  processes: number;
  /** request[p][r]: instances of r that p is waiting for. */
  request: number[][];
  /** assign[p][r]: instances of r held by p. */
  assign: number[][];
}

export const pName = (p: number) => `P${p + 1}`;
export const rName = (r: number) => `R${r + 1}`;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

/** Makes the matrices rectangular and keeps assignments within the instance counts. */
export function normalize(g: Graph): Graph {
  const m = clamp(g.instances.length, 1, LIMITS.maxResources);
  const n = clamp(g.processes, 1, LIMITS.maxProcesses);
  const instances = Array.from({ length: m }, (_, r) =>
    clamp(g.instances[r] ?? 1, 1, LIMITS.maxInstances),
  );
  const cell = (mat: number[][], p: number, r: number) =>
    clamp(mat[p]?.[r] ?? 0, 0, LIMITS.maxEdgeCount);
  const request = Array.from({ length: n }, (_, p) =>
    Array.from({ length: m }, (_, r) => cell(g.request, p, r)),
  );
  const assign = Array.from({ length: n }, (_, p) =>
    Array.from({ length: m }, (_, r) => cell(g.assign, p, r)),
  );
  // drop assignments beyond the instance count (later processes lose first)
  for (let r = 0; r < m; r++) {
    let left = instances[r]!;
    for (let p = 0; p < n; p++) {
      assign[p]![r] = Math.min(assign[p]![r]!, left);
      left -= assign[p]![r]!;
    }
  }
  // A process cannot ask for more than the type can ever supply (instances minus what it
  // already holds); otherwise it would be "stuck" under a no-cycle verdict.
  for (let p = 0; p < n; p++) {
    for (let r = 0; r < m; r++) {
      request[p]![r] = Math.min(request[p]![r]!, instances[r]! - assign[p]![r]!);
    }
  }
  return { instances, processes: n, request, assign };
}

export function available(g: Graph): number[] {
  return g.instances.map((inst, r) => inst - g.assign.reduce((a, row) => a + row[r]!, 0));
}

export type EdgeKind = 'request' | 'assign';
export interface Edge {
  kind: EdgeKind;
  p: number;
  r: number;
  count: number;
  /** Graph node names in direction order: [from, to]. */
  from: string;
  to: string;
}

export function edges(g: Graph): Edge[] {
  const out: Edge[] = [];
  for (let p = 0; p < g.processes; p++) {
    for (let r = 0; r < g.instances.length; r++) {
      if (g.request[p]![r]! > 0)
        out.push({ kind: 'request', p, r, count: g.request[p]![r]!, from: pName(p), to: rName(r) });
      if (g.assign[p]![r]! > 0)
        out.push({ kind: 'assign', p, r, count: g.assign[p]![r]!, from: rName(r), to: pName(p) });
    }
  }
  return out;
}

export interface CycleInfo {
  cycles: string[][];
  /** Edges that lie on at least one cycle, as "from>to". */
  onCycle: Set<string>;
}

// Generous cap: the largest UI graph (5 × 4) has under a hundred cycles.
export function findCycles(g: Graph, max = 1000): CycleInfo {
  const es = edges(g);
  const adj = new Map<string, string[]>();
  for (const e of es) adj.set(e.from, [...(adj.get(e.from) ?? []), e.to]);
  const nodes = [...new Set(es.flatMap((e) => [e.from, e.to]))].sort();
  const cycles: string[][] = [];
  const onCycle = new Set<string>();
  for (const start of nodes) {
    // only report a cycle from its smallest node to avoid duplicates
    const path: string[] = [start];
    const visit = (u: string) => {
      for (const v of adj.get(u) ?? []) {
        if (cycles.length >= max) return;
        if (v === start) {
          cycles.push([...path]);
          for (let i = 0; i < path.length; i++)
            onCycle.add(`${path[i]}>${path[(i + 1) % path.length]}`);
        } else if (!path.includes(v) && v > start) {
          path.push(v);
          visit(v);
          path.pop();
        }
      }
    };
    visit(start);
  }
  return { cycles, onCycle };
}

export type Verdict = 'no-cycle' | 'deadlock' | 'cycle-safe';

export interface Reduction {
  /** Processes in the order they could finish. */
  order: number[];
  /** Processes that never could: deadlocked. */
  stuck: number[];
}

export function reduce(g: Graph): Reduction {
  const finished = new Array<boolean>(g.processes).fill(false);
  const avail = available(g);
  const order: number[] = [];
  for (;;) {
    const p = finished.findIndex(
      (f, i) => !f && g.request[i]!.every((need, r) => need <= avail[r]!),
    );
    if (p < 0) break;
    finished[p] = true;
    order.push(p);
    g.assign[p]!.forEach((a, r) => {
      avail[r]! += a;
    });
  }
  return { order, stuck: finished.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0) };
}

/**
 * A cycle proves deadlock when every resource type on it has a single instance (textbook rule).
 * Only the resources on the cycles count: a multi-instance resource elsewhere changes nothing.
 */
export function cycleSingleInstance(g: Graph, cycles: readonly (readonly string[])[]): boolean {
  return cycles.some((c) =>
    c.every((node) => !node.startsWith('R') || g.instances[Number(node.slice(1)) - 1] === 1),
  );
}

export function verdictOf(g: Graph): Verdict {
  if (findCycles(g).cycles.length === 0) return 'no-cycle';
  return reduce(g).stuck.length > 0 ? 'deadlock' : 'cycle-safe';
}

export interface RagState {
  graph: Graph;
  /** Processes that have finished (released everything) so far. */
  finished: readonly boolean[];
  /** Finished processes in the order the reduction removed them. */
  order: readonly number[];
  available: readonly number[];
  /** Process handled in this step. */
  current: number | null;
  /** Set on the last step. */
  verdict: Verdict | null;
  stuck: readonly number[];
}

export function simulate(raw: Graph): Trace<RagState, StringKey> {
  const g = normalize(raw);
  const finished = new Array<boolean>(g.processes).fill(false);
  const order: number[] = [];
  const avail = available(g);
  const cyc = findCycles(g);
  const steps: Step<RagState, StringKey>[] = [];
  const snap = (
    current: number | null,
    verdict: Verdict | null,
    stuck: number[] = [],
  ): RagState => ({
    graph: g,
    finished: [...finished],
    order: [...order],
    available: [...avail],
    current,
    verdict,
    stuck,
  });
  steps.push({
    state: snap(null, null),
    narration: {
      key:
        cyc.cycles.length === 0
          ? 'start.noCycle'
          : cycleSingleInstance(g, cyc.cycles)
            ? cyc.cycles.length === 1
              ? 'start.cycleSingleOne'
              : 'start.cycleSingle'
            : cyc.cycles.length === 1
              ? 'start.cycleMultiOne'
              : 'start.cycleMulti',
      // i18n-ok: avail is a resource vector
      params: { cycles: cyc.cycles.length, avail: avail.join(', ') },
    },
    marks: ['cycle'],
  });
  for (;;) {
    const p = finished.findIndex(
      (f, i) => !f && g.request[i]!.every((need, r) => need <= avail[r]!),
    );
    if (p < 0) break;
    finished[p] = true;
    order.push(p);
    const released = g.assign[p]!.map((a, r) => (a > 0 ? `${a}×${rName(r)}` : '')).filter(Boolean);
    g.assign[p]!.forEach((a, r) => {
      avail[r]! += a;
    });
    steps.push({
      state: snap(p, null),
      narration: {
        // describe what it was waiting for and what it gives back
        key: g.request[p]!.some((x) => x > 0)
          ? released.length
            ? 'reduce.ok'
            : 'reduce.okReturn'
          : released.length
            ? 'reduce.okIdle'
            : 'reduce.okNothing',
        // i18n-ok: released and avail are resource vectors
        params: { p: pName(p), released: released.join(', '), avail: avail.join(', ') },
      },
      marks: ['reduce'],
    });
  }
  const stuck = finished.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0);
  const verdict: Verdict =
    cyc.cycles.length === 0 ? 'no-cycle' : stuck.length ? 'deadlock' : 'cycle-safe';
  steps.push({
    state: snap(null, verdict, stuck),
    narration: {
      key:
        verdict === 'deadlock'
          ? order.length === 0
            ? 'end.deadlockNone'
            : 'end.deadlock'
          : verdict === 'cycle-safe'
            ? 'end.cycleSafe'
            : 'end.noCycle',
      params: { stuck: stuck.map(pName) },
    },
    marks: [verdict === 'no-cycle' ? 'verdict-none' : 'verdict'],
  });
  return steps;
}

export function emptyMatrix(n: number, m: number): number[][] {
  return Array.from({ length: n }, () => new Array<number>(m).fill(0));
}

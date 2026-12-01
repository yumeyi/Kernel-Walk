import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Disk-arm scheduling on a single moving-head disk. A request is just a cylinder number; the cost
 * of serving it is the distance the head travels. Conventions (stated in the lesson text):
 *  - SSTF breaks ties toward the lower cylinder.
 *  - SCAN / C-SCAN always travel to the physical end of the disk before turning/jumping, even if
 *    no request is left there; LOOK / C-LOOK turn at the last request instead.
 *  - Circular variants count the return trip (a fast seek) in the total, and also report it
 *    separately.
 *  - Requests at the head's own cylinder are served first (distance 0).
 */

export const ALGORITHMS = ['fcfs', 'sstf', 'scan', 'cscan', 'look', 'clook'] as const;
export type Algorithm = (typeof ALGORITHMS)[number];
export type Direction = 'up' | 'down';

export const LIMITS = {
  minCylinders: 10,
  maxCylinders: 1000,
  maxRequests: 24,
} as const;

export interface DiskInput {
  algorithm: Algorithm;
  /** Number of cylinders; valid positions are 0 … cylinders − 1. */
  cylinders: number;
  head: number;
  /** Initial sweep direction for SCAN-family algorithms. */
  direction: Direction;
  requests: number[];
}

export type MoveKind = 'serve' | 'edge' | 'jump';

export interface DiskState {
  head: number;
  /** Total head travel so far, including jumps. */
  total: number;
  /** Part of `total` caused by circular return trips. */
  jumped: number;
  /** Cylinders in the order they were served. */
  served: number[];
  /** Requests still waiting. */
  pending: number[];
  /** Every position the head has been at (starting position first). */
  path: number[];
  /** Sweep direction of the latest move (null before the first move). */
  heading: Direction | null;
  done: boolean;
  truncated: boolean;
}

const SWEEPS = new Set<Algorithm>(['scan', 'look', 'cscan', 'clook']);

interface Move {
  kind: MoveKind;
  to: number;
  /** Whether this move serves a request at its destination. */
  serve: boolean;
  /** SCAN family: served on the return sweep (after turning around or jumping back). */
  back?: boolean;
}

/** Clamp every field into the legal range so the engine never throws or loops. */
export function normalize(input: DiskInput): DiskInput {
  const cylinders = clampInt(input.cylinders, LIMITS.minCylinders, LIMITS.maxCylinders);
  const clampPos = (v: number) => clampInt(v, 0, cylinders - 1);
  return {
    algorithm: ALGORITHMS.includes(input.algorithm) ? input.algorithm : 'fcfs',
    cylinders,
    head: clampPos(input.head),
    direction: input.direction === 'down' ? 'down' : 'up',
    requests: input.requests.slice(0, LIMITS.maxRequests).map(clampPos),
  };
}

function clampInt(v: number, lo: number, hi: number): number {
  const n = Number.isFinite(v) ? Math.round(v) : lo;
  return Math.max(lo, Math.min(hi, n));
}

const asc = (a: number, b: number) => a - b;
const desc = (a: number, b: number) => b - a;

/** The sequence of head moves for `input` (already normalized). */
export function plan(input: DiskInput): Move[] {
  const { algorithm, head, direction, requests, cylinders } = input;
  const serve = (to: number): Move => ({ kind: 'serve', to, serve: true });
  const serveBack = (to: number): Move => ({ kind: 'serve', to, serve: true, back: true });
  const lastCyl = cylinders - 1;
  if (requests.length === 0) return [];
  switch (algorithm) {
    case 'fcfs':
      return requests.map(serve);
    case 'sstf': {
      const left = [...requests];
      const out: Move[] = [];
      let pos = head;
      while (left.length > 0) {
        let best = 0;
        for (let i = 1; i < left.length; i++) {
          const di = Math.abs(left[i]! - pos);
          const db = Math.abs(left[best]! - pos);
          if (di < db || (di === db && left[i]! < left[best]!)) best = i;
        }
        pos = left.splice(best, 1)[0]!;
        out.push(serve(pos));
      }
      return out;
    }
    default:
      break;
  }
  // SCAN family: split the queue into what lies ahead of the head and what lies behind it.
  const up = direction === 'up';
  const ahead = requests.filter((r) => (up ? r >= head : r <= head)).sort(up ? asc : desc);
  const behind = requests.filter((r) => (up ? r < head : r > head));
  const out: Move[] = ahead.map(serve);
  const edge = up ? lastCyl : 0;
  const farEdge = up ? 0 : lastCyl;
  const last = out.length > 0 ? out[out.length - 1]!.to : head;
  switch (algorithm) {
    case 'scan':
      if (last !== edge) out.push({ kind: 'edge', to: edge, serve: false });
      out.push(...behind.sort(up ? desc : asc).map(serveBack));
      break;
    case 'look':
      out.push(...behind.sort(up ? desc : asc).map(serveBack));
      break;
    case 'cscan':
      if (last !== edge) out.push({ kind: 'edge', to: edge, serve: false });
      if (behind.length > 0) {
        if (edge !== farEdge) out.push({ kind: 'jump', to: farEdge, serve: false });
        out.push(...behind.sort(up ? asc : desc).map(serveBack));
      }
      break;
    case 'clook': {
      if (behind.length > 0) {
        const order = behind.sort(up ? asc : desc);
        out.push({ kind: 'jump', to: order[0]!, serve: true });
        out.push(...order.slice(1).map(serveBack));
      }
      break;
    }
  }
  return out;
}

export function simulate(raw: DiskInput): Trace<DiskState, StringKey> {
  const input = normalize(raw);
  const moves = plan(input);
  const start: DiskState = {
    head: input.head,
    total: 0,
    jumped: 0,
    served: [],
    pending: [...input.requests],
    path: [input.head],
    heading: null,
    done: moves.length === 0,
    truncated: raw.requests.length > LIMITS.maxRequests,
  };
  const steps: Step<DiskState, StringKey>[] = [
    {
      state: start,
      narration: {
        key: input.requests.length === 0 ? 'step.empty' : 'step.start',
        params: { head: input.head },
      },
      marks: ['init'],
    },
  ];
  let cur = start;
  moves.forEach((m, i) => {
    const dist = Math.abs(m.to - cur.head);
    const pending = [...cur.pending];
    if (m.serve) pending.splice(pending.indexOf(m.to), 1);
    const state: DiskState = {
      head: m.to,
      total: cur.total + dist,
      jumped: cur.jumped + (m.kind === 'jump' ? dist : 0),
      served: m.serve ? [...cur.served, m.to] : cur.served,
      pending,
      path: [...cur.path, m.to],
      heading: m.to > cur.head ? 'up' : m.to < cur.head ? 'down' : cur.heading,
      done: i === moves.length - 1,
      truncated: cur.truncated,
    };
    const params = { from: cur.head, to: m.to, d: dist, total: state.total };
    steps.push({
      state,
      narration: {
        key:
          m.kind === 'serve'
            ? dist === 0
              ? 'step.serveHere'
              : 'step.serve'
            : m.kind === 'edge'
              ? 'step.edge'
              : m.serve
                ? 'step.jumpServe'
                : 'step.jump',
        params,
      },
      // FCFS/SSTF have one serving line; the SCAN family separates the first sweep from the return.
      marks: [
        m.kind !== 'serve'
          ? m.kind
          : SWEEPS.has(input.algorithm)
            ? m.back
              ? 'back'
              : 'ahead'
            : 'serve',
      ],
    });
    cur = state;
  });
  return steps;
}

export interface DiskMetrics {
  total: number;
  /** Travel excluding circular return trips. */
  sweep: number;
  average: number;
  served: number;
}

export function metrics(trace: Trace<DiskState, StringKey>): DiskMetrics {
  const s = trace[trace.length - 1]!.state;
  return {
    total: s.total,
    sweep: s.total - s.jumped,
    average: s.served.length === 0 ? 0 : s.total / s.served.length,
    served: s.served.length,
  };
}

export function compareAll(input: DiskInput): { algorithm: Algorithm; metrics: DiskMetrics }[] {
  return ALGORITHMS.map((algorithm) => ({
    algorithm,
    metrics: metrics(simulate({ ...input, algorithm })),
  }));
}

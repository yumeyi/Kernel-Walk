import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mesi = 'M' | 'E' | 'S' | 'I';
export const CORES = 2;

/** One core reads or writes the shared cache line. */
export type Action = { kind: 'read' | 'write'; core: number };

export interface State {
  /** MESI state of the line in each core’s cache. */
  states: Mesi[];
  /** Version of the data held by each cache (null when invalid). */
  data: (number | null)[];
  /** What main memory holds. */
  memory: number;
  /** The last bus transaction (snooped by the other core), or null. */
  /** Bus transactions of this step; a snooped M line adds the owner's write-back to the request. */
  bus: 'BusRd' | 'BusRdX' | 'BusUpgr' | 'BusRd + WriteBack' | 'BusRdX + WriteBack' | null;
  /** Bus transactions so far: a proxy for coherence traffic. */
  traffic: number;
  /** Version of the most recent write. */
  latest: number;
}

export const LIMITS = { maxActions: 40 } as const;

export const initialState = (): State => ({
  states: ['I', 'I'],
  data: [null, null],
  memory: 0,
  bus: null,
  traffic: 0,
  latest: 0,
});

type P = Record<string, string | number>;
interface R {
  state: State;
  key: StringKey;
  params?: P;
  marks: string[];
}

/**
 * Snooping MESI with write-back caches, one line, two cores.
 * M odified: only copy, differs from memory. E xclusive: only copy, equals memory.
 * S hared: may be in several caches, equals memory. I nvalid.
 */
function apply(s: State, a: Action): R {
  const me = a.core;
  const other = 1 - me;
  const p: P = { core: me + 1, other: other + 1 };
  const states = [...s.states];
  const data = [...s.data];
  let memory = s.memory;
  let bus: State['bus'] = null;
  let traffic = s.traffic;
  let latest = s.latest;
  const mine = s.states[me]!;
  const theirs = s.states[other]!;

  if (a.kind === 'read') {
    if (mine !== 'I') {
      return {
        state: { ...s, bus: null },
        key: `read.hit${mine}` as StringKey,
        params: { ...p, v: data[me]! },
        marks: ['read-hit'],
      };
    }
    bus = 'BusRd';
    traffic++;
    if (theirs === 'M') {
      memory = data[other]!; // the owner supplies the data and memory is updated
      states[other] = 'S';
      states[me] = 'S';
      data[me] = data[other]!;
      return {
        state: { states, data, memory, bus: 'BusRd + WriteBack', traffic: traffic + 1, latest },
        key: 'read.missM',
        params: { ...p, v: data[me]! },
        marks: ['read-miss', 'read-shared', 'snoop-wb', 'snoop-share'],
      };
    }
    if (theirs === 'E' || theirs === 'S') {
      states[other] = 'S';
      states[me] = 'S';
      data[me] = data[other]!;
      return {
        state: { states, data, memory, bus, traffic, latest },
        key: 'read.missShared',
        params: { ...p, v: data[me]! },
        marks: ['read-miss', 'read-shared', 'snoop-share'],
      };
    }
    states[me] = 'E';
    data[me] = memory;
    return {
      state: { states, data, memory, bus, traffic, latest },
      key: 'read.missAlone',
      params: { ...p, v: memory },
      marks: ['read-miss', 'read-excl'],
    };
  }

  // write
  latest = s.latest + 1;
  if (mine === 'M') {
    data[me] = latest;
    return {
      state: { ...s, data, latest, bus: null },
      key: 'write.hitM',
      params: { ...p, v: latest },
      marks: ['write-data'],
    };
  }
  if (mine === 'E') {
    states[me] = 'M';
    data[me] = latest;
    return {
      state: { ...s, states, data, latest, bus: null },
      key: 'write.hitE',
      params: { ...p, v: latest },
      marks: ['write-data'],
    };
  }
  if (mine === 'S') {
    bus = 'BusUpgr';
    traffic++;
    states[me] = 'M';
    data[me] = latest;
    const hadOther = theirs !== 'I';
    if (hadOther) {
      states[other] = 'I';
      data[other] = null;
    }
    return {
      state: { states, data, memory, bus, traffic, latest },
      key: 'write.hitS',
      params: { ...p, v: latest },
      marks: ['write-upgr', 'write-data', ...(hadOther ? ['snoop-inv'] : [])],
    };
  }
  // write miss: read-for-ownership
  bus = 'BusRdX';
  traffic++;
  const wasModified = theirs === 'M';
  if (wasModified) {
    memory = data[other]!;
    traffic++;
    bus = 'BusRdX + WriteBack';
  }
  states[me] = 'M';
  data[me] = latest;
  const hadCopy = theirs !== 'I';
  if (hadCopy) {
    states[other] = 'I';
    data[other] = null;
  }
  return {
    state: { states, data, memory, bus, traffic, latest },
    key: hadCopy ? 'write.missInvalidate' : 'write.missAlone',
    params: { ...p, v: latest },
    marks: [
      'write-rdx',
      'write-data',
      ...(wasModified ? ['snoop-wb'] : []),
      ...(hadCopy ? ['snoop-inv'] : []),
    ],
  };
}

export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const safe: Action = {
        kind: action.kind === 'write' ? 'write' : 'read',
        core: action.core === 1 ? 1 : 0,
      };
      const r = apply(state, safe);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

/** Invariants of MESI; used by tests and by a dev assertion. */
export function coherent(s: State): boolean {
  const owners = s.states.filter((x) => x === 'M' || x === 'E').length;
  if (owners > 1) return false;
  if (owners === 1 && s.states.some((x) => x === 'S')) return false;
  s.states.forEach((st, i) => {
    if (st === 'I' && s.data[i] !== null) throw new Error('invalid line holds data');
  });
  const valid = s.data.filter((d): d is number => d !== null);
  if (valid.length > 1 && new Set(valid).size > 1) return false;
  // The newest data is always held by a valid cache, or memory has it.
  const newest = s.latest;
  return valid.includes(newest) || s.memory === newest;
}

// ------------------------------------------------------------------ UMA vs NUMA
export const NUMA = { local: 80, remote: 140 } as const; // ns, order of magnitude
export const UMA_NS = 100;

export interface NumaInput {
  /** Fraction of memory accesses that hit the local node (0–1). */
  localFraction: number;
}
export function averageLatency(i: NumaInput): number {
  const f = Math.min(1, Math.max(0, Number.isFinite(i.localFraction) ? i.localFraction : 0));
  return f * NUMA.local + (1 - f) * NUMA.remote;
}

import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Arch = 'cs' | 'p2p' | 'asym' | 'sym';
export const ARCHS: Arch[] = ['cs', 'p2p', 'asym', 'sym'];

/** Nodes are addressed by their index in the architecture’s node list, so one action log works for all of them. */
export type Action =
  { kind: 'fail'; node: number } | { kind: 'repair'; node: number } | { kind: 'tick' };

export const NODES: Record<Arch, string[]> = {
  cs: ['Server'],
  p2p: ['P1', 'P2', 'P3', 'P4', 'P5'],
  asym: ['A', 'B'],
  sym: ['N1', 'N2', 'N3'],
};
/** Units of service that can be served: users (client–server, clusters) or content items (peer-to-peer). */
export const TOTAL: Record<Arch, number> = { cs: 4, p2p: 5, asym: 4, sym: 6 };
/** Heartbeat intervals a standby waits before it takes over. */
export const MISS_LIMIT = 2;
/** Users a symmetric-cluster node can handle at most. */
export const NODE_CAPACITY = 3;

export interface State {
  arch: Arch;
  up: boolean[];
  /** Asymmetric cluster: which node currently provides the service (null = nobody). */
  active: number | null;
  /** Asymmetric cluster: missed heartbeats of the active node. Symmetric cluster: per node, failure noticed by the others. */
  missed: number;
  detected: boolean[];
  served: number;
  total: number;
  /** Nodes whose failure alone brings the service to zero. */
  spof: number[];
  last: { node: number | null } | null;
}

export const LIMITS = { maxActions: 40 } as const;

/** How many units are served for a given set of nodes and detection state. */
function served(arch: Arch, up: boolean[], active: number | null, detected: boolean[]): number {
  switch (arch) {
    case 'cs':
      return up[0] ? TOTAL.cs : 0;
    case 'p2p':
      // Item i is stored on peer i and, as a replica, on peer i+1.
      return up.filter((_, i) => up[i] || up[(i + 1) % up.length]).length;
    case 'asym':
      return active !== null && up[active] ? TOTAL.asym : 0;
    case 'sym': {
      const alive = up.filter(Boolean).length;
      const undetectedUsers = up.reduce((n, u, i) => n + (!u && !detected[i] ? 2 : 0), 0);
      return Math.max(0, Math.min(TOTAL.sym - undetectedUsers, alive * NODE_CAPACITY));
    }
  }
}

/** Nodes that alone bring the service to zero, found by trying each failure on a healthy system. */
export function singlePointsOfFailure(arch: Arch): number[] {
  const n = NODES[arch].length;
  return NODES[arch]
    .map((_, i) => i)
    .filter((i) => {
      const up = Array.from({ length: n }, (_, j) => j !== i);
      // Counted after the architecture has had time to react (failover or redistribution).
      const active = arch === 'asym' ? (i === 0 ? 1 : 0) : 0;
      return (
        served(
          arch,
          up,
          active,
          up.map(() => true),
        ) === 0
      );
    });
}

function derive(s: Omit<State, 'served' | 'total' | 'spof'>): State {
  return {
    ...s,
    served: served(s.arch, s.up, s.active, s.detected),
    total: TOTAL[s.arch],
    spof: singlePointsOfFailure(s.arch),
  };
}

export function initialState(arch: Arch): State {
  const n = NODES[arch].length;
  return derive({
    arch,
    up: Array(n).fill(true),
    active: arch === 'asym' ? 0 : null,
    missed: 0,
    detected: Array(n).fill(true),
    last: null,
  });
}

type R = {
  state: State;
  key: StringKey;
  params?: Record<string, string | number>;
  marks: string[];
};

function apply(s: State, a: Action): R {
  const names = NODES[s.arch];
  // a refused action changes nothing, but its highlight must not point at the previous action
  const refuse = (key: StringKey, params?: R['params']): R => ({
    state: { ...s, last: null },
    key,
    params,
    marks: [],
  });
  const pct = (st: State) => Math.round((st.served * 100) / st.total);

  if (a.kind === 'tick') {
    let { active, missed } = s;
    const detected = [...s.detected];
    let key: StringKey = 'step.tick';
    const marks = ['heartbeat'];
    if (s.arch === 'asym') {
      if (active !== null && !s.up[active]) {
        const standby = s.up.findIndex((u, i) => u && i !== active);
        if (standby < 0) {
          // missed heartbeats are counted by a live standby; with none, nobody notices anything
          key = 'step.noStandby';
          marks.push('hb-nostandby');
        } else {
          missed += 1;
          marks.push('hb-missed');
          if (missed >= MISS_LIMIT) {
            active = standby;
            missed = 0;
            key = 'step.failover';
            marks.push('hb-failover');
          } else key = 'step.missed';
        }
      }
    } else if (s.arch === 'sym') {
      // with every node down nobody is left to notice; the failures still count as known
      if (s.up.some(Boolean) && s.up.some((u, i) => !u && !detected[i])) {
        key = 'step.detect';
        marks.push('hb-detect');
      }
      s.up.forEach((u, i) => {
        if (!u) detected[i] = true;
      });
    } else marks.push('hb-none');
    const st = derive({ ...s, active, missed, detected, last: null });
    // "nothing needs to change" only while everything is served (Fix16 L-U27-01/02)
    if (key === 'step.tick' && st.served < st.total)
      key =
        s.arch === 'cs'
          ? 'step.tickDown.cs'
          : s.arch === 'p2p'
            ? 'step.tickDown.p2p'
            : s.up.some(Boolean)
              ? 'step.tickFull.sym'
              : 'step.tickDown.symNone';
    return {
      state: st,
      key,
      params: {
        n: missed,
        limit: MISS_LIMIT,
        node: active === null ? '–' : names[active]!,
        pct: pct(st),
        cap: NODE_CAPACITY,
      },
      marks,
    };
  }

  const i = a.node;
  if (!Number.isInteger(i) || i < 0 || i >= names.length) return refuse('step.badnode');
  const name = names[i]!;
  if (a.kind === 'fail') {
    if (!s.up[i]) return refuse('step.alreadyDown', { node: name });
    const up = s.up.map((u, j) => (j === i ? false : u));
    const detected = s.detected.map((d, j) => (j === i ? false : d));
    const st = derive({ ...s, up, detected, last: { node: i } });
    // symmetric: what the next heartbeat can bring back, by the same served() formula
    const symKey: StringKey = !up.some(Boolean)
      ? 'step.fail.symAll'
      : served(
            'sym',
            up,
            null,
            up.map((u, j) => u || detected[j]! || j === i),
          ) <= st.served
        ? 'step.fail.symFull'
        : 'step.fail.sym';
    // peer-to-peer: the items whose other holder is already down lose their last copy
    const lostWith =
      s.arch === 'p2p'
        ? [(i + names.length - 1) % names.length, (i + 1) % names.length].filter((j) => !s.up[j])
        : [];
    return {
      state: st,
      key:
        s.arch === 'p2p' && lostWith.length
          ? lostWith.length === 1
            ? 'step.fail.p2pLost'
            : 'step.fail.p2pLostTwo'
          : s.arch === 'asym'
            ? i === s.active
              ? s.up.some((u, j) => u && j !== i)
                ? 'step.fail.asym'
                : 'step.fail.asymNoStandby'
              : s.active !== null && s.up[s.active]
                ? 'step.fail.asymStandby'
                : 'step.fail.asymLast'
            : s.arch === 'sym'
              ? symKey
              : (`step.fail.${s.arch}` as StringKey),
      params: {
        node: name,
        pct: pct(st),
        n: st.up.filter(Boolean).length,
        limit: MISS_LIMIT,
        a: lostWith[0] === undefined ? '–' : names[lostWith[0]]!,
        b: lostWith[1] === undefined ? '–' : names[lostWith[1]]!,
        cap: NODE_CAPACITY,
      },
      marks: ['fail'],
    };
  }
  if (s.up[i]) return refuse('step.alreadyUp', { node: name });
  const up = s.up.map((u, j) => (j === i ? true : u));
  const detected = s.detected.map((d, j) => (j === i ? true : d));
  // Asymmetric cluster, while the active node is down nobody provides the service: the active node
  // returning resumes its role, any other node returning starts the service (conventions). With the
  // active node up, a returning node simply becomes the standby.
  let { active, missed } = s;
  if (s.arch === 'asym' && active !== null && !s.up[active]) {
    if (i !== active) active = i;
    missed = 0;
  }
  const st = derive({ ...s, up, detected, active, missed, last: { node: i } });
  const tookOver = s.arch === 'asym' && active === i && s.active !== i;
  return {
    state: st,
    key: tookOver ? 'step.repairTakeover' : 'step.repair',
    params: { node: name, pct: pct(st) },
    marks: tookOver ? ['repair', 'repair-takeover'] : ['repair'],
  };
}

/** Pure reducer over the action log; invalid requests leave the state unchanged. */
export function simulate(arch: Arch, actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    {
      state: initialState(arch),
      narration: { key: `step.init.${arch}` as StringKey },
      marks: ['init'],
    },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

export const SIMS: Record<Arch, (actions: readonly Action[]) => Trace<State, StringKey>> = {
  cs: (a) => simulate('cs', a),
  p2p: (a) => simulate('p2p', a),
  asym: (a) => simulate('asym', a),
  sym: (a) => simulate('sym', a),
};

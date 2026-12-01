import { buildActionTrace } from '@/engine/actionTrace';
import type { Narration, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mode = 'nfs' | 'afs';
export const MODES: Mode[] = ['nfs', 'afs'];
export type Client = 'A' | 'B';
export const CLIENTS: Client[] = ['A', 'B'];

export type Action =
  | { kind: 'open'; client: Client }
  | { kind: 'read'; client: Client }
  | { kind: 'write'; client: Client }
  | { kind: 'close'; client: Client }
  | { kind: 'tick' };

/** NFS-style attribute-cache timeout, in ticks: how long a client trusts its cache without asking the server. */
export const NFS_TIMEOUT = 3;

export interface ClientState {
  open: boolean;
  /** Version of the file held in the client’s cache; null = nothing cached. */
  cache: number | null;
  /** NFS: the cache is trusted until this tick. */
  validUntil: number;
  /** AFS: the server’s callback promise is still intact. */
  callback: boolean;
  dirty: boolean;
}
export interface State {
  mode: Mode;
  now: number;
  /** Current version of the file on the server. Versions are counted up on every write. */
  server: number;
  /** AFS: clients holding a callback promise. NFS keeps no per-client state, so this stays empty. */
  callbacks: Client[];
  clients: Record<Client, ClientState>;
  nextVersion: number;
  messages: number;
  staleReads: number;
  /** Result of the last read, for display. */
  lastRead: { client: Client; version: number; stale: boolean } | null;
}

export const LIMITS = { maxActions: 40 } as const;

const fresh = (): ClientState => ({
  open: false,
  cache: null,
  validUntil: 0,
  callback: false,
  dirty: false,
});

export function initialState(mode: Mode): State {
  return {
    mode,
    now: 0,
    server: 1,
    callbacks: [],
    clients: { A: fresh(), B: fresh() },
    nextVersion: 2,
    messages: 0,
    staleReads: 0,
    lastRead: null,
  };
}

type R = {
  state: State;
  key: StringKey;
  params?: Narration['params'];
  marks: string[];
};

function apply(s: State, a: Action): R {
  // a refused action changes nothing, but the "last read" line must not linger from earlier
  const refuse = (key: StringKey, params?: R['params']): R => ({
    state: { ...s, lastRead: null },
    key,
    params,
    marks: [],
  });
  if (a.kind === 'tick') {
    return {
      state: { ...s, now: s.now + 1, lastRead: null },
      key: 'step.tick',
      params: { now: s.now + 1 },
      marks: ['tick'],
    };
  }
  const c = a.client;
  if (!CLIENTS.includes(c)) return refuse('step.badclient');
  const me = s.clients[c];
  const set = (patch: Partial<ClientState>, extra: Partial<State> = {}): State => ({
    ...s,
    ...extra,
    lastRead: null,
    clients: { ...s.clients, [c]: { ...me, ...patch } },
  });

  if (a.kind === 'open') {
    if (me.open) return refuse('step.alreadyOpen', { c });
    if (s.mode === 'nfs') {
      // Close-to-open consistency: opening always asks the server whether the file changed.
      const changed = me.cache !== s.server;
      return {
        state: set(
          { open: true, cache: s.server, validUntil: s.now + NFS_TIMEOUT },
          { messages: s.messages + 1 + (changed ? 1 : 0) },
        ),
        key: changed ? 'step.nfsOpenFetch' : 'step.nfsOpenSame',
        params: { c, v: s.server, t: NFS_TIMEOUT },
        marks: ['nfs-open'],
      };
    }
    if (me.cache !== null && me.callback) {
      return {
        state: set({ open: true }),
        key: 'step.afsOpenLocal',
        params: { c, v: me.cache },
        marks: ['afs-open'],
      };
    }
    return {
      state: set(
        { open: true, cache: s.server, callback: true },
        {
          messages: s.messages + 1,
          callbacks: s.callbacks.includes(c) ? s.callbacks : [...s.callbacks, c],
        },
      ),
      key: 'step.afsOpenFetch',
      params: { c, v: s.server },
      marks: ['afs-open'],
    };
  }

  if (!me.open) return refuse('step.notOpen', { c });

  if (a.kind === 'read') {
    let cache = me.cache!;
    let validUntil = me.validUntil;
    let messages = s.messages;
    let revalidated = false;
    if (s.mode === 'nfs' && s.now >= me.validUntil) {
      revalidated = true;
      // Unsent local writes must survive revalidation: only the attribute timer is renewed.
      if (!me.dirty) {
        messages += 1 + (cache !== s.server ? 1 : 0);
        cache = s.server;
      } else {
        messages += 1;
      }
      validUntil = s.now + NFS_TIMEOUT;
    }
    const stale = !me.dirty && cache !== s.server;
    const st = {
      ...set({ cache, validUntil }, { messages, staleReads: s.staleReads + (stale ? 1 : 0) }),
      lastRead: { client: c, version: cache, stale },
    };
    const key: StringKey = me.dirty
      ? revalidated
        ? 'step.readOwnCheck'
        : 'step.readOwn'
      : s.mode === 'nfs'
        ? revalidated
          ? messages - s.messages > 1
            ? 'step.nfsReadFetch'
            : 'step.nfsReadCheck'
          : stale
            ? 'step.nfsReadStale'
            : 'step.nfsReadCached'
        : stale
          ? 'step.afsReadStale'
          : 'step.afsRead';
    return {
      state: st,
      key,
      params: { c, v: cache, server: s.server, t: NFS_TIMEOUT },
      marks: [s.mode === 'nfs' ? 'nfs-read' : 'afs-read'],
    };
  }

  if (a.kind === 'write') {
    return {
      state: set({ cache: s.nextVersion, dirty: true }, { nextVersion: s.nextVersion + 1 }),
      key: 'step.write',
      params: { c, v: s.nextVersion },
      marks: ['write'],
    };
  }

  // close
  if (!me.dirty) {
    return {
      state: set({ open: false }),
      key: 'step.closeClean',
      params: { c },
      marks: [s.mode === 'nfs' ? 'nfs-close' : 'afs-close'],
    };
  }
  if (s.mode === 'nfs') {
    return {
      state: set({ open: false, dirty: false }, { server: me.cache!, messages: s.messages + 1 }),
      key: 'step.nfsClose',
      params: { c, v: me.cache! },
      marks: ['nfs-close'],
    };
  }
  const broken = s.callbacks.filter((o) => o !== c);
  // The writer just stored its version on the server, so its cached copy is current: it holds the callback.
  const clients = { ...s.clients, [c]: { ...me, open: false, dirty: false, callback: true } };
  for (const o of broken) clients[o] = { ...clients[o], callback: false };
  return {
    state: {
      ...s,
      server: me.cache!,
      callbacks: [c],
      clients,
      messages: s.messages + 1 + broken.length,
      lastRead: null,
    },
    key: broken.length ? 'step.afsCloseBreak' : 'step.afsClose',
    params: { c, v: me.cache!, n: broken.length, who: broken },
    marks: ['afs-close'],
  };
}

/** Pure reducer over the action log; invalid requests (reading a closed file, double open) change nothing. */
export function simulate(mode: Mode, actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    {
      state: initialState(mode),
      narration: { key: `step.init.${mode}` as StringKey },
      marks: ['init'],
    },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

export const SIMS: Record<Mode, (actions: readonly Action[]) => Trace<State, StringKey>> = {
  nfs: (a) => simulate('nfs', a),
  afs: (a) => simulate('afs', a),
};

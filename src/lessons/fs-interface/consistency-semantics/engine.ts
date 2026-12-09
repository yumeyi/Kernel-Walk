import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mode = 'unix' | 'session' | 'immutable';
export const MODES: Mode[] = ['unix', 'session', 'immutable'];
export const USERS = ['A', 'B'] as const;
export type User = (typeof USERS)[number];

export type Action = { kind: 'open' | 'read' | 'write' | 'close'; user: User };

export interface Handle {
  /** immutable mode: the version this handle is bound to; otherwise 0. */
  version: number;
  /** session mode: the private working copy; other modes: unused. */
  local: string[];
  /** Contents of the shared file when the handle was opened (session mode). */
  base: string[];
}
export interface State {
  mode: Mode;
  /** Tokens of the shared file (unix, session) or of each immutable version (index = version − 1). */
  versions: string[][];
  handles: Record<User, Handle | null>;
  writes: Record<User, number>;
  /** Tokens that were once written and later vanished from the shared file (lost updates). */
  lost: string[];
  /** What the acting user last read, for display. */
  seen: { user: User; tokens: string[] } | null;
}

export const LIMITS = { maxActions: 40 } as const;

export const initialState = (mode: Mode): State => ({
  mode,
  versions: [['base']],
  handles: { A: null, B: null },
  writes: { A: 0, B: 0 },
  lost: [],
  seen: null,
});

export const master = (s: State) => s.versions[s.versions.length - 1]!;
const show = (t: string[]) => t.join(' ');

type P = Record<string, string | number>;
interface R {
  state: State;
  key: StringKey;
  params?: P;
  marks: string[];
}

/** What a handle shows its user right now. */
/**
 * How a user's open view relates to the shared file: `stale` when the shared file moved on since
 * the handle saw it, `ahead` when (session semantics) the user has changes not yet written back.
 */
export function freshness(s: State, user: User): 'fresh' | 'stale' | 'ahead' | null {
  const h = s.handles[user];
  if (!h) return null;
  if (s.mode === 'session') {
    if (show(h.local) !== show(h.base)) return 'ahead';
    return show(master(s)) !== show(h.base) ? 'stale' : 'fresh';
  }
  return show(view(s, user)!) !== show(master(s)) ? 'stale' : 'fresh';
}

export function view(s: State, user: User): string[] | null {
  const h = s.handles[user];
  if (!h) return null;
  if (s.mode === 'session') return h.local;
  if (s.mode === 'immutable') return s.versions[h.version - 1]!;
  return master(s);
}

function apply(s: State, a: Action): R {
  const u = a.user;
  const h = s.handles[u];
  const p: P = { u };
  const keep = (key: StringKey, params: P = p): R => ({
    state: { ...s, seen: null },
    key,
    params,
    marks: [],
  });
  const withHandle = (nh: Handle | null, extra: Partial<State> = {}): State => ({
    ...s,
    handles: { ...s.handles, [u]: nh },
    seen: null,
    ...extra,
  });

  if (a.kind === 'open') {
    if (h) return keep('step.alreadyOpen');
    const cur = master(s);
    const nh: Handle = {
      version: s.mode === 'immutable' ? s.versions.length : 0,
      local: [...cur],
      base: [...cur],
    };
    return {
      state: withHandle(nh),
      key: `open.${s.mode}` as StringKey,
      params: { u, content: show(cur), ver: nh.version },
      marks: ['open'],
    };
  }
  if (!h) return keep('step.notOpen');

  if (a.kind === 'read') {
    const t = view(s, u)!;
    const fr = freshness(s, u);
    return {
      state: { ...s, seen: { user: u, tokens: t } },
      key: fr === 'ahead' ? 'step.readOwn' : fr === 'stale' ? 'step.readStale' : 'step.read',
      params: { u, content: show(t), latest: show(master(s)) },
      marks: ['read'],
    };
  }

  if (a.kind === 'write') {
    const tok = `${u}${s.writes[u] + 1}`;
    const writes = { ...s.writes, [u]: s.writes[u] + 1 };
    if (s.mode === 'unix') {
      const next = [...master(s), tok];
      return {
        state: withHandle(h, { versions: [next], writes }),
        key: 'write.unix',
        params: { u, tok },
        marks: ['write'],
      };
    }
    if (s.mode === 'session') {
      return {
        state: withHandle({ ...h, local: [...h.local, tok] }, { writes }),
        key: 'write.session',
        params: { u, tok },
        marks: ['write'],
      };
    }
    // immutable: never modify a version — publish a new one and make the name point at it.
    const base = s.versions[h.version - 1]!;
    const versions = [...s.versions, [...base, tok]];
    const lostNow = master(s).filter((t) => !versions[versions.length - 1]!.includes(t));
    return {
      state: withHandle(
        { ...h, version: versions.length },
        // an update that reappears in the current version is no longer lost
        {
          versions,
          writes,
          lost: [...s.lost, ...lostNow].filter((t) => !versions[versions.length - 1]!.includes(t)),
        },
      ),
      key: lostNow.length ? 'write.immutableLost' : 'write.immutable',
      params: { u, tok, ver: versions.length, lost: show(lostNow) },
      marks: ['write'],
    };
  }

  // close
  if (s.mode === 'session') {
    const changed = show(h.local) !== show(h.base);
    if (!changed)
      return { state: withHandle(null), key: 'close.sessionClean', params: p, marks: ['close'] };
    const cur = master(s);
    const lostNow = cur.filter((t) => !h.local.includes(t));
    return {
      state: withHandle(null, {
        versions: [[...h.local]],
        lost: [...s.lost, ...lostNow].filter((t) => !h.local.includes(t)),
      }),
      key: lostNow.length ? 'close.sessionLost' : 'close.sessionWrite',
      params: { u, content: show(h.local), lost: show(lostNow) },
      marks: ['close'],
    };
  }
  // session mode returned above, so only the unix and immutable closes are left
  return {
    state: withHandle(null),
    key: s.mode === 'unix' ? 'close.unix' : 'close.immutable',
    params: p,
    marks: ['close'],
  };
}

export function simulate(actions: readonly Action[], mode: Mode): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(mode), narration: { key: `init.${mode}` as StringKey }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

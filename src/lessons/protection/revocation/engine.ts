import { buildActionTrace } from '@/engine/actionTrace';
import type { Narration, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Method = 'reacq' | 'back' | 'indirect' | 'key';
export const METHODS: Method[] = ['reacq', 'back', 'indirect', 'key'];
export type Dom = 'D1' | 'D2' | 'D3' | 'D4';
export const DOMS: Dom[] = ['D1', 'D2', 'D3', 'D4'];
/** D1 owns the object and always keeps its own access. */
export const OWNER: Dom = 'D1';

export type Action =
  | { kind: 'grant'; from: Dom; to: Dom }
  | { kind: 'use'; dom: Dom }
  | { kind: 'revoke'; target: Dom | 'all' }
  | { kind: 'tick' }
  | { kind: 'reacquire'; dom: Dom };

export interface Cap {
  holder: Dom;
  /** Indirection: the table entry this capability points through. Copies share their source’s entry. */
  group: number;
  /** Keys: the key stamped on the capability when it was issued. */
  key: number;
  /** Reacquisition: the capability has expired and must be obtained again. */
  stale: boolean;
}

export interface State {
  method: Method;
  caps: Cap[];
  nextGroup: number;
  masterKey: number;
  /** Reacquisition: domains the owner no longer wants to re-issue to (takes effect at reacquire). */
  denied: Dom[];
  last: { dom: Dom; ok: boolean } | null;
}

export type Status = 'none' | 'valid' | 'pending' | 'stale' | 'dead';

export const LIMITS = { maxActions: 40 } as const;

export function initialState(method: Method): State {
  return {
    method,
    caps: [{ holder: OWNER, group: 1, key: 1, stale: false }],
    nextGroup: 2,
    masterKey: 1,
    denied: [],
    last: null,
  };
}

const capOf = (s: State, d: Dom): Cap | undefined => s.caps.find((c) => c.holder === d);

/** What a domain’s holding looks like right now (a function of the state only). */
export function statusOf(s: State, d: Dom): Status {
  const c = capOf(s, d);
  if (!c) return 'none';
  if (s.method === 'key' && c.key !== s.masterKey) return 'dead';
  if (c.stale) return 'stale';
  if (s.method === 'reacq' && s.denied.includes(d)) return 'pending';
  return 'valid';
}

/**
 * Reacquisition: an expired capability whose holder is on the denied list. The owner will not
 * re-issue it, so reacquiring fails too. Narration (engine) and card (Stage) both read this.
 */
export const isRefusedStale = (s: State, d: Dom): boolean =>
  s.method === 'reacq' && statusOf(s, d) === 'stale' && s.denied.includes(d);

const usable = (s: State, d: Dom): boolean => {
  const st = statusOf(s, d);
  return st === 'valid' || st === 'pending';
};

type R = {
  state: State;
  key: StringKey;
  params?: Narration['params'];
  marks: string[];
};

const names = (ds: readonly string[]): string | string[] => (ds.length ? [...ds] : '–');

function apply(s: State, a: Action): R {
  // steps that change nothing still drop the previous step's highlight
  const still = s.last ? { ...s, last: null } : s;
  const refuse = (k: StringKey, params?: R['params']): R => ({
    state: still,
    key: k,
    params,
    marks: [],
  });
  switch (a.kind) {
    case 'grant': {
      if (a.from === a.to) return refuse('step.grantSelf');
      if (!usable(s, a.from)) return refuse('step.grantNoCap', { from: a.from });
      // A capability killed by a key change is dead weight: reissuing replaces it.
      // So is an expired one under reacquisition: a fresh grant renews it.
      const held = capOf(s, a.to) ? statusOf(s, a.to) : 'none';
      if (held !== 'none' && held !== 'dead' && held !== 'stale')
        return refuse('step.hasCap', { to: a.to });
      const src = capOf(s, a.from)!;
      // Under indirection the owner creates a fresh table entry per grant; copies reuse the source’s entry.
      const fresh = a.from === OWNER;
      const cap: Cap = {
        holder: a.to,
        group: fresh ? s.nextGroup : src.group,
        key: s.masterKey,
        stale: false,
      };
      // the owner re-issuing to a denied domain also takes it off the denied list (see below)
      const undeny = fresh && s.method === 'reacq' && s.denied.includes(a.to);
      return {
        state: {
          ...s,
          caps: [...s.caps.filter((c) => c.holder !== a.to), cap],
          // A deliberate new grant by the owner overrides an earlier revocation of this domain; a
          // copy handed on by another holder does not (the denied list is the owner's policy).
          denied: fresh ? s.denied.filter((d) => d !== a.to) : s.denied,
          nextGroup: fresh ? s.nextGroup + 1 : s.nextGroup,
          last: null,
        },
        key: undeny
          ? 'step.grantOwnerUndeny'
          : (`${fresh ? 'step.grantOwner' : 'step.grantCopy'}.${s.method}` as StringKey),
        params: { from: a.from, to: a.to },
        marks: ['grant'],
      };
    }
    case 'use': {
      const ok = usable(s, a.dom);
      const st = statusOf(s, a.dom);
      const state = { ...s, last: { dom: a.dom, ok } };
      // the key comparison is part of the check only under the keys method
      const marks = s.method === 'key' ? ['use', 'use-key'] : ['use'];
      if (st === 'pending') return { state, key: 'step.usePending', params: { dom: a.dom }, marks };
      if (ok) return { state, key: 'step.useOk', params: { dom: a.dom }, marks };
      const k: StringKey =
        st === 'stale'
          ? isRefusedStale(s, a.dom)
            ? 'step.useStaleDenied'
            : 'step.useStale'
          : st === 'dead'
            ? 'step.useDead'
            : 'step.useNone';
      return { state, key: k, params: { dom: a.dom }, marks };
    }
    case 'tick': {
      if (s.method !== 'reacq') return { state: still, key: 'step.tickNoop', marks: ['tick'] };
      // every capability but the owner's has already expired (or none was issued): nothing changes
      if (!s.caps.some((c) => c.holder !== OWNER && !c.stale))
        return { state: still, key: 'step.tickNothing', marks: ['tick'] };
      return {
        state: {
          ...s,
          caps: s.caps.map((c) => (c.holder === OWNER ? c : { ...c, stale: true })),
          last: null,
        },
        key: 'step.tick',
        marks: ['tick'],
      };
    }
    case 'reacquire': {
      if (s.method !== 'reacq') return refuse('step.reacqNA');
      const c = capOf(s, a.dom);
      if (!c || !c.stale) return refuse('step.reacqNothing', { dom: a.dom });
      if (s.denied.includes(a.dom)) {
        return {
          state: { ...s, caps: s.caps.filter((x) => x !== c), last: { dom: a.dom, ok: false } },
          key: 'step.reacqRefused',
          params: { dom: a.dom },
          marks: ['reacquire'],
        };
      }
      return {
        state: {
          ...s,
          caps: s.caps.map((x) => (x === c ? { ...x, stale: false } : x)),
          last: { dom: a.dom, ok: true },
        },
        key: 'step.reacqOk',
        params: { dom: a.dom },
        marks: ['reacquire'],
      };
    }
    case 'revoke': {
      if (a.target === OWNER) return refuse('step.revokeOwner');
      const targets = a.target === 'all' ? DOMS.filter((d) => d !== OWNER) : [a.target];
      const base = { target: a.target };
      const all = a.target === 'all';
      const none: StringKey = all ? 'step.revokeNoneAll' : 'step.revokeNone';
      if (s.method === 'reacq') {
        // Every target is already on the denied list: nothing changes.
        if (targets.every((d) => s.denied.includes(d)))
          return refuse(all ? 'step.revokeReacqAgainAll' : 'step.revokeReacqAgain', base);
        // With no working capability among the targets there is nothing left to expire.
        const working = targets.some((d) => capOf(s, d) && !capOf(s, d)!.stale);
        const key: StringKey = working
          ? all
            ? 'step.revokeReacqAll'
            : 'step.revokeReacq'
          : all
            ? 'step.revokeReacqIdleAll'
            : 'step.revokeReacqIdle';
        return {
          state: { ...s, denied: [...new Set([...s.denied, ...targets])], last: null },
          key,
          params: base,
          marks: ['revoke-reacq'],
        };
      }
      if (s.method === 'back') {
        const lost = s.caps.filter((c) => targets.includes(c.holder)).map((c) => c.holder);
        return {
          state: { ...s, caps: s.caps.filter((c) => !targets.includes(c.holder)), last: null },
          key: !lost.length ? none : all ? 'step.revokeBackAll' : 'step.revokeBack',
          params: { ...base, lost: names(lost) },
          marks: ['revoke-back'],
        };
      }
      if (s.method === 'indirect') {
        const groups = new Set(
          s.caps.filter((c) => targets.includes(c.holder)).map((c) => c.group),
        );
        groups.delete(1); // the owner’s own entry is never revoked
        const dead = s.caps.filter((c) => groups.has(c.group));
        return {
          state: { ...s, caps: s.caps.filter((c) => !groups.has(c.group)), last: null },
          key: !dead.length ? none : all ? 'step.revokeIndirectAll' : 'step.revokeIndirect',
          params: {
            ...base,
            lost: names(dead.map((c) => c.holder)),
            entries: names([...groups].sort((x, y) => x - y).map((g) => `#${g}`)),
          },
          marks: ['revoke-indirect'],
        };
      }
      // keys: a single master key can only be replaced for everybody; the owner re-stamps its own capability
      // The keys method tracks no copies, so the key is replaced even when no target holds a
      // working capability; only the narration differs (Fix14 L-revocation-02, owner decision D8).
      const masterKey = s.masterKey + 1;
      // who actually loses access: every other domain whose capability carries the current key
      const lost = DOMS.filter((d) => d !== OWNER && statusOf(s, d) === 'valid');
      const hit = targets.some((d) => lost.includes(d));
      const key: StringKey = !lost.length
        ? all
          ? 'step.revokeKeyIdleAll'
          : 'step.revokeKeyNobody'
        : all
          ? 'step.revokeKeyAll'
          : !hit
            ? 'step.revokeKeyIdle'
            : lost.length === 1
              ? 'step.revokeKeyOnly'
              : 'step.revokeKey';
      return {
        state: {
          ...s,
          masterKey,
          caps: s.caps.map((c) => (c.holder === OWNER ? { ...c, key: masterKey } : c)),
          last: null,
        },
        key,
        params: { ...base, lost: names(lost) },
        marks: ['revoke-key'],
      };
    }
  }
}

/** Pure reducer over the action log under one revocation method; invalid requests change nothing. */
export function simulate(method: Method, actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(method), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

/** One stable function per method so `useActionLog` only recomputes when the method changes. */
export const SIMS: Record<Method, (actions: readonly Action[]) => Trace<State, StringKey>> = {
  reacq: (a) => simulate('reacq', a),
  back: (a) => simulate('back', a),
  indirect: (a) => simulate('indirect', a),
  key: (a) => simulate('key', a),
};

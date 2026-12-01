import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/** Ring 0 is the most privileged (x86 convention); a lower number can touch anything a higher one can. */
export type Ring = 0 | 1 | 2 | 3;
export type Target = 'kmem' | 'drv' | 'lib' | 'user';
export type Gate = 'syscall' | 'driver';
export type FileName = 'shadow' | 'notes';
export type Prog = 'passwd' | 'ls';

export type Action =
  | { kind: 'touch'; target: Target }
  | { kind: 'call'; gate: Gate }
  | { kind: 'jump'; ring: Ring }
  | { kind: 'ret' }
  | { kind: 'exec'; prog: Prog }
  | { kind: 'read'; file: FileName };

export const TARGETS: Target[] = ['kmem', 'drv', 'lib', 'user'];
export const GATES: Gate[] = ['syscall', 'driver'];
export const FILES: FileName[] = ['shadow', 'notes'];
export const PROGS: Prog[] = ['passwd', 'ls'];
export const RINGS: Ring[] = [0, 1, 2, 3];

/** The ring each kind of data lives in (its access bracket). */
export const TARGET_RING: Record<Target, Ring> = { kmem: 0, drv: 1, lib: 2, user: 3 };
export const GATE_RING: Record<Gate, Ring> = { syscall: 0, driver: 1 };
export const ROOT = 0;
export const ALICE = 1000;
/** File owner; the file is accessible only to its owner and to root (mode 600 / 0600 style). */
export const FILE_OWNER: Record<FileName, number> = { shadow: ROOT, notes: ALICE };
/** Both programs are owned by root; only `passwd` has the setuid bit. */
export const PROG_SETUID: Record<Prog, boolean> = { passwd: true, ls: false };

export interface Frame {
  ring: Ring;
  /** Effective user id: what file-permission checks look at. */
  euid: number;
  kind: 'base' | 'gate' | 'exec';
  /** Gate or program name, for display. */
  name: string;
}
export interface State {
  /** Call stack; `stack[0]` is the login shell. The top frame is the running domain. */
  stack: Frame[];
  faults: number;
  /** Outcome of the last action, for highlighting. */
  last: 'ok' | 'fault' | 'denied' | null; // denied = refused by a permission check (EACCES), not a CPU fault
  lastTarget: Target | null;
}

export const LIMITS = { maxActions: 40, maxDepth: 6 } as const;
export const RUID = ALICE;

export function initialState(): State {
  return {
    stack: [{ ring: 3, euid: ALICE, kind: 'base', name: 'shell' }],
    faults: 0,
    last: null,
    lastTarget: null,
  };
}

export const top = (s: State): Frame => s.stack[s.stack.length - 1]!;

/** A subject in `ring` may touch data whose bracket is `objRing` iff ring ≤ objRing. */
export const ringAllows = (ring: Ring, objRing: Ring): boolean => ring <= objRing;
/** UNIX discretionary check as used here: owner or root. */
export const fileAllows = (euid: number, file: FileName): boolean =>
  euid === ROOT || euid === FILE_OWNER[file];

type R = {
  state: State;
  key: StringKey;
  params?: Record<string, string | number>;
  marks: string[];
};

function apply(s: State, a: Action): R {
  const cur = top(s);
  const ok = (state: Partial<State>, key: StringKey, marks: string[], params?: R['params']): R => ({
    state: { ...s, last: 'ok', lastTarget: null, ...state },
    key,
    params,
    marks,
  });
  const fault = (
    mark: string,
    key: StringKey,
    params?: R['params'],
    target: Target | null = null,
  ): R => ({
    state: { ...s, faults: s.faults + 1, last: 'fault', lastTarget: target },
    key,
    params,
    marks: [mark],
  });
  // a refused request changes nothing, but must not leave the previous step's highlight behind
  const refuse = (key: StringKey, params?: R['params'], marks: string[] = []): R => ({
    state: s.last || s.lastTarget ? { ...s, last: null, lastTarget: null } : s,
    key,
    params,
    marks,
  });

  switch (a.kind) {
    case 'touch': {
      const need = TARGET_RING[a.target];
      const params = { ring: cur.ring, need, target: a.target };
      if (ringAllows(cur.ring, need)) {
        // SMAP applies to every supervisor ring (0–2) touching a user page
        const key: StringKey = cur.ring < 3 && need === 3 ? 'step.touchOkUser' : 'step.touchOk';
        return ok({ lastTarget: a.target }, key, ['touch'], params);
      }
      // Paging's user/supervisor bit only separates ring 3 from rings 0–2.
      const key: StringKey = cur.ring === 3 ? 'step.touchFaultUser' : 'step.touchFault';
      return fault('fault-touch', key, params, a.target);
    }
    case 'call': {
      const to = GATE_RING[a.gate];
      if (s.stack.length >= LIMITS.maxDepth) return refuse('step.depth', { n: LIMITS.maxDepth });
      if (to > cur.ring)
        return refuse('step.outward', { gate: a.gate, from: cur.ring, to }, ['outward']);
      const frame: Frame = { ring: to, euid: cur.euid, kind: 'gate', name: a.gate };
      // a gate into the caller's own ring changes nothing about privilege
      return ok(
        { stack: [...s.stack, frame] },
        to === cur.ring ? 'step.callSame' : 'step.call',
        ['call'],
        {
          gate: a.gate,
          from: cur.ring,
          to,
        },
      );
    }
    case 'jump': {
      if (a.ring < cur.ring)
        return fault('fault-jump', 'step.jumpFault', { from: cur.ring, to: a.ring });
      return refuse('step.jumpNoop', { from: cur.ring, to: a.ring });
    }
    case 'ret': {
      if (s.stack.length === 1) return refuse('step.retEmpty');
      const popped = cur;
      const back = s.stack[s.stack.length - 2]!;
      return ok(
        { stack: s.stack.slice(0, -1) },
        popped.kind === 'gate' ? 'step.retGate' : 'step.retExec',
        ['ret'],
        { name: popped.name, back: back.name, ring: back.ring, euid: back.euid },
      );
    }
    case 'exec': {
      if (cur.ring !== 3) return refuse('step.execKernel', { ring: cur.ring });
      if (s.stack.length >= LIMITS.maxDepth) return refuse('step.depth', { n: LIMITS.maxDepth });
      const setuid = PROG_SETUID[a.prog];
      const euid = setuid ? ROOT : cur.euid;
      const frame: Frame = { ring: 3, euid, kind: 'exec', name: a.prog };
      return ok(
        { stack: [...s.stack, frame] },
        setuid ? 'step.execSetuid' : 'step.execPlain',
        setuid ? ['exec', 'exec-setuid'] : ['exec'],
        {
          prog: a.prog,
          euid,
          ruid: RUID,
        },
      );
    }
    case 'read': {
      const params = { file: a.file, euid: cur.euid, owner: FILE_OWNER[a.file] };
      if (fileAllows(cur.euid, a.file)) return ok({}, 'step.fileOk', ['file'], params);
      return {
        state: { ...s, faults: s.faults + 1, last: 'denied', lastTarget: null },
        key: 'step.fileDenied',
        params,
        marks: ['file-denied'],
      };
    }
  }
}

/** Pure reducer over the action log. Invalid requests (outward call, empty return) leave the state unchanged. */
export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

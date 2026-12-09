import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Dom = 'D1' | 'D2' | 'D3';
export type Obj = 'F1' | 'F2' | 'F3' | 'printer';
export type Col = Obj | Dom;
export type Right = 'read' | 'write' | 'execute' | 'print';

export const DOMS: Dom[] = ['D1', 'D2', 'D3'];
export const OBJS: Obj[] = ['F1', 'F2', 'F3', 'printer'];
export const COLS: Col[] = [...OBJS, ...DOMS];
export const RIGHTS: Right[] = ['read', 'write', 'execute', 'print'];
/** Which operations make sense for which object; the matrix never holds anything else. */
export const VALID: Record<Obj, Right[]> = {
  F1: ['read', 'write', 'execute'],
  F2: ['read', 'write', 'execute'],
  F3: ['read', 'write', 'execute'],
  printer: ['print'],
};

/**
 * Entries are plain tokens: an operation (`read`…), a management right (`switch`, `owner`,
 * `control`) or a copyable operation written with a star (`read*`).
 */
export type Matrix = Record<string, readonly string[]>;
export const key = (d: Dom, c: Col): string => `${d}|${c}`;
export const cell = (m: Matrix, d: Dom, c: Col): readonly string[] => m[key(d, c)] ?? [];

export type Action =
  | { kind: 'access'; right: Right; obj: Obj }
  | { kind: 'switch'; to: Dom }
  | { kind: 'copy'; right: Right; obj: Obj; to: Dom }
  | { kind: 'grant'; right: Right; obj: Obj; to: Dom; copyable: boolean }
  | { kind: 'delete'; right: Right; obj: Obj; from: Dom };

export interface State {
  matrix: Matrix;
  current: Dom;
  /** Count of requests the matrix refused. */
  denied: number;
  /** Cell touched by the last action, and whether it succeeded. */
  last: { dom: Dom; col: Col; ok: boolean } | null;
}

export const LIMITS = { maxActions: 40 } as const;

const ORDER = ['owner', 'control', 'switch', 'read', 'write', 'execute', 'print'];
const rank = (tok: string) => ORDER.indexOf(tok.replace('*', '')) * 2 + (tok.endsWith('*') ? 1 : 0);
// `read*` already includes `read`, so a cell never lists both
const sorted = (tokens: string[]) =>
  [...new Set(tokens)]
    .filter((t, _, all) => t.endsWith('*') || !all.includes(`${t}*`))
    .sort((a, b) => rank(a) - rank(b));

export function initialMatrix(): Matrix {
  return {
    [key('D1', 'F1')]: ['owner', 'read', 'write'],
    [key('D1', 'F3')]: ['read*'],
    [key('D1', 'D2')]: ['switch'],
    [key('D2', 'F2')]: ['owner', 'read', 'write'],
    [key('D2', 'printer')]: ['print'],
    [key('D2', 'D3')]: ['switch', 'control'],
    [key('D3', 'F3')]: ['owner', 'read', 'write', 'execute'],
    [key('D3', 'D1')]: ['switch'],
  };
}

export function initialState(): State {
  return { matrix: initialMatrix(), current: 'D1', denied: 0, last: null };
}

type R = {
  state: State;
  key: StringKey;
  params?: Record<string, string | number>;
  marks: string[];
};

const withCell = (m: Matrix, d: Dom, c: Col, tokens: string[]): Matrix => {
  const next = { ...m };
  const v = sorted(tokens);
  if (v.length === 0) delete next[key(d, c)];
  else next[key(d, c)] = v;
  return next;
};

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((t, i) => t === b[i]);
/** How a cell spells a right it holds: `read*` if starred, else `read`. */
const heldForm = (tokens: readonly string[], right: string) =>
  tokens.includes(`${right}*`) ? `${right}*` : right;

function apply(s: State, a: Action): R {
  const cur = s.current;
  const deny = (dom: Dom, col: Col, k: StringKey, marks: string[], params: R['params']): R => ({
    state: { ...s, denied: s.denied + 1, last: { dom, col, ok: false } },
    key: k,
    params,
    marks,
  });
  const done = (
    state: Partial<State> & { dom: Dom; col: Col },
    k: StringKey,
    marks: string[],
    params: R['params'],
  ): R => {
    const { dom, col, ...rest } = state;
    return { state: { ...s, ...rest, last: { dom, col, ok: true } }, key: k, params, marks };
  };
  const refuse = (k: StringKey, params?: R['params']): R => ({
    // nothing changes, but the previous step's cell is no longer the one being acted on
    state: s.last ? { ...s, last: null } : s,
    key: k,
    params,
    marks: [],
  });

  switch (a.kind) {
    case 'access': {
      // a right that does not exist for this object (print on a file) is not a denied request
      if (!VALID[a.obj].includes(a.right))
        return refuse('step.badRight', { right: a.right, obj: a.obj });
      const rights = cell(s.matrix, cur, a.obj);
      const has = rights.includes(a.right) || rights.includes(`${a.right}*`);
      const held = rights.includes(`${a.right}*`) ? `${a.right}*` : a.right;
      const params = { dom: cur, right: a.right, obj: a.obj, held };
      return has
        ? done({ dom: cur, col: a.obj }, 'step.accessOk', ['access'], params)
        : deny(cur, a.obj, 'step.accessDenied', ['access-denied'], params);
    }
    case 'switch': {
      if (a.to === cur) return refuse('step.switchSelf', { dom: cur });
      const params = { from: cur, to: a.to };
      return cell(s.matrix, cur, a.to).includes('switch')
        ? done({ dom: cur, col: a.to, current: a.to }, 'step.switchOk', ['switch'], params)
        : deny(cur, a.to, 'step.switchDenied', ['switch-denied'], params);
    }
    case 'copy': {
      if (!VALID[a.obj].includes(a.right))
        return refuse('step.badRight', { right: a.right, obj: a.obj });
      if (a.to === cur) return refuse('step.toSelf', { dom: cur });
      const params = { dom: cur, right: a.right, obj: a.obj, to: a.to };
      if (!cell(s.matrix, cur, a.obj).includes(`${a.right}*`)) {
        // the cell checked is the copier's own (it lacks the starred right), so that is the one marked
        return deny(cur, a.obj, 'step.copyDenied', ['copy-denied'], params);
      }
      // Limited copy: the receiver gets the plain right, without the star, so it cannot spread it further.
      const before = cell(s.matrix, a.to, a.obj);
      const matrix = withCell(s.matrix, a.to, a.obj, [...before, a.right]);
      // the receiver already holds the right (or its starred form): nothing changes
      if (same(cell(matrix, a.to, a.obj), before))
        return refuse('step.copyHeld', { ...params, held: heldForm(before, a.right) });
      return done({ dom: a.to, col: a.obj, matrix }, 'step.copyOk', ['copy'], params);
    }
    case 'grant': {
      if (!VALID[a.obj].includes(a.right))
        return refuse('step.badRight', { right: a.right, obj: a.obj });
      const tok = a.copyable ? `${a.right}*` : a.right;
      const params = { dom: cur, right: tok, obj: a.obj, to: a.to };
      if (!cell(s.matrix, cur, a.obj).includes('owner')) {
        return deny(a.to, a.obj, 'step.grantDenied', ['grant-denied'], params);
      }
      const before = cell(s.matrix, a.to, a.obj);
      const matrix = withCell(s.matrix, a.to, a.obj, [...before, tok]);
      if (same(cell(matrix, a.to, a.obj), before))
        return refuse('step.grantHeld', { ...params, held: heldForm(before, a.right) });
      return done({ dom: a.to, col: a.obj, matrix }, 'step.grantOk', ['grant'], params);
    }
    case 'delete': {
      if (!VALID[a.obj].includes(a.right))
        return refuse('step.badRight', { right: a.right, obj: a.obj });
      const params = { dom: cur, right: a.right, obj: a.obj, from: a.from };
      const isOwner = cell(s.matrix, cur, a.obj).includes('owner');
      const hasControl = cell(s.matrix, cur, a.from).includes('control');
      if (!isOwner && !hasControl)
        return deny(a.from, a.obj, 'step.deleteDenied', ['delete-denied'], params);
      const before = cell(s.matrix, a.from, a.obj);
      const after = before.filter((t) => t !== a.right && t !== `${a.right}*`);
      if (after.length === before.length) return refuse('step.nothing', params);
      return done(
        { dom: a.from, col: a.obj, matrix: withCell(s.matrix, a.from, a.obj, after) },
        'step.deleteOk',
        [isOwner ? 'delete-owner' : 'delete-control'],
        { ...params, via: isOwner ? 'owner' : 'control' },
      );
    }
  }
}

/** Pure reducer over the action log; refused requests (denied or malformed) leave the matrix unchanged. */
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

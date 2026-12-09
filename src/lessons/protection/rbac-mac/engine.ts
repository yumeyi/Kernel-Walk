import type { Step, Trace } from '@/engine/trace';
import {
  LEVELS,
  OBJS,
  PROCS,
  ROLE_DOMAINS,
  TE_RULES,
  USER_ROLES,
  type MlsModel,
  type Perm,
} from './model';
import type { StringKey } from './strings';

export interface Input {
  proc: string;
  obj: string;
  perm: Perm;
}

export type Verdict = 'allow' | 'deny';
export interface State {
  proc: string;
  obj: string;
  perm: Perm;
  dac: { verdict: Verdict; via: 'root' | 'owner' | 'other' } | null;
  rbac: { verdict: Verdict; why: 'ok' | 'role' | 'domain' } | null;
  te: { verdict: Verdict; rule: boolean } | null;
  final: Verdict | null;
}

/** UNIX DAC as modeled here: root bypasses the check; otherwise owner bits for the owner, “other” bits for everyone else (group omitted). */
export function dacCheck(uid: number, owner: number, mode: string, perm: Perm) {
  const bit = perm === 'read' ? 4 : 2;
  const digit = (i: number) => Number(mode[mode.length - 3 + i] ?? 0);
  if (uid === 0) return { verdict: 'allow' as Verdict, via: 'root' as const };
  const via = uid === owner ? ('owner' as const) : ('other' as const);
  const bits = digit(via === 'owner' ? 0 : 2);
  return { verdict: ((bits & bit) !== 0 ? 'allow' : 'deny') as Verdict, via };
}

export function rbacCheck(user: string, role: string, domain: string) {
  if (!USER_ROLES[user]?.includes(role))
    return { verdict: 'deny' as Verdict, why: 'role' as const };
  if (!ROLE_DOMAINS[role]?.includes(domain))
    return { verdict: 'deny' as Verdict, why: 'domain' as const };
  return { verdict: 'allow' as Verdict, why: 'ok' as const };
}

export function teCheck(domain: string, type: string, perm: Perm) {
  const rule = TE_RULES.find(
    (r) => r.domain === domain && r.type === type && r.perms.includes(perm),
  );
  return { verdict: (rule ? 'allow' : 'deny') as Verdict, rule: Boolean(rule) };
}

/** Unknown ids fall back to the first process/object (and an unknown permission to read), as in `simulateMls`. */
export function simulate(input: Input): Trace<State, StringKey> {
  const p = PROCS.find((x) => x.id === input.proc) ?? PROCS[0]!;
  const o = OBJS.find((x) => x.id === input.obj) ?? OBJS[0]!;
  const perm: Perm = input.perm === 'write' ? 'write' : 'read';
  const base = { proc: p.id, obj: o.id, perm };
  const dac = dacCheck(p.uid, o.owner, o.mode, perm);
  const rbac = rbacCheck(p.user, p.role, p.domain);
  const te = teCheck(p.domain, o.type, perm);
  const denied = [
    dac.verdict === 'deny' && 'DAC',
    rbac.verdict === 'deny' && 'RBAC',
    te.verdict === 'deny' && 'MAC', // the type-enforcement layer, labeled MAC on screen
  ].filter(Boolean) as string[];
  const final: Verdict = denied.length === 0 ? 'allow' : 'deny';

  const steps: Step<State, StringKey>[] = [
    {
      state: { ...base, dac: null, rbac: null, te: null, final: null },
      narration: { key: 'step.init', params: { uid: p.uid, domain: p.domain, type: o.type, perm } },
      marks: ['init'],
    },
    {
      state: { ...base, dac, rbac: null, te: null, final: null },
      narration: {
        key:
          dac.verdict === 'deny'
            ? 'step.dacDeny'
            : dac.via === 'root'
              ? 'step.dacRoot'
              : dac.via === 'owner'
                ? 'step.dacOwner'
                : 'step.dacOther',
        params: { uid: p.uid, owner: o.owner, mode: o.mode, perm },
      },
      marks: ['dac'],
    },
    {
      state: { ...base, dac, rbac, te: null, final: null },
      narration: {
        key:
          rbac.why === 'ok'
            ? 'step.rbacOk'
            : rbac.why === 'role'
              ? 'step.rbacRole'
              : 'step.rbacDomain',
        params: { user: p.user, role: p.role, domain: p.domain },
      },
      marks:
        rbac.why === 'role'
          ? [`rbac-user-${p.user}`]
          : rbac.why === 'domain'
            ? [`rbac-role-${p.role}`]
            : [`rbac-user-${p.user}`, `rbac-role-${p.role}`],
    },
    {
      state: { ...base, dac, rbac, te, final: null },
      narration: {
        key: te.rule ? 'step.teAllow' : 'step.teDeny',
        // `rule` is the permission as policy syntax; `perm` is shown as a word in the prose
        params: { domain: p.domain, type: o.type, perm, rule: perm },
      },
      marks: [te.rule ? `te-${p.domain}-${o.type}` : 'te-default'],
    },
    {
      state: { ...base, dac, rbac, te, final },
      narration: {
        key: final === 'allow' ? 'step.finalAllow' : 'step.finalDeny',
        params: { by: denied.join(' + ') },
      },
      marks: [final === 'allow' ? 'final-allow' : 'final-deny'],
    },
  ];
  return steps;
}

// --- Multilevel security --------------------------------------------------------------------

export interface MlsInput {
  model: MlsModel;
  /** Subject's level (clearance, or integrity level for Biba). */
  subj: number;
  /** Object's level (classification, or integrity level for Biba). */
  obj: number;
  perm: Perm;
}

/** The subject's level relative to the object's. */
export type Cmp = 'above' | 'equal' | 'below';

export interface MlsState {
  model: MlsModel;
  subj: number;
  obj: number;
  perm: Perm;
  cmp: Cmp | null;
  rule: Verdict | null;
  final: Verdict | null;
}

const clampLevel = (n: number) =>
  Math.max(0, Math.min(LEVELS - 1, Number.isFinite(n) ? Math.round(n) : 0));

export const compareLevels = (subj: number, obj: number): Cmp =>
  subj > obj ? 'above' : subj === obj ? 'equal' : 'below';

/**
 * Bell–LaPadula: no read up (simple security property), no write down (*-property).
 * Biba, its mirror for integrity: no read down (simple integrity), no write up (*-integrity).
 * The original *-property is modeled: a write up is allowed (a "blind" write).
 */
export function mlsCheck(model: MlsModel, subj: number, obj: number, perm: Perm): Verdict {
  const ok =
    model === 'blp'
      ? perm === 'read'
        ? obj <= subj
        : obj >= subj
      : perm === 'read'
        ? obj >= subj
        : obj <= subj;
  return ok ? 'allow' : 'deny';
}

/** Pure and deterministic; out-of-range levels are clamped so the engine never throws. */
export function simulateMls(input: MlsInput): Trace<MlsState, StringKey> {
  const model: MlsModel = input.model === 'biba' ? 'biba' : 'blp';
  const perm: Perm = input.perm === 'write' ? 'write' : 'read';
  const subj = clampLevel(input.subj);
  const obj = clampLevel(input.obj);
  const cmp = compareLevels(subj, obj);
  const verdict = mlsCheck(model, subj, obj, perm);
  const base = { model, subj, obj, perm };
  // the view replaces the level numbers with their names, and `perm` with a word
  const params = { subj, obj, perm };
  const blindWrite = model === 'blp' && perm === 'write' && cmp === 'below';
  const finalKey: StringKey =
    verdict === 'deny'
      ? (`mls.final.deny.${model}.${perm}` as const)
      : blindWrite
        ? 'mls.final.blindWrite'
        : (`mls.final.allow.${model}` as const);
  return [
    {
      state: { ...base, cmp: null, rule: null, final: null },
      narration: { key: `mls.init.${model}`, params },
      marks: ['mls-init'],
    },
    {
      state: { ...base, cmp, rule: null, final: null },
      narration: { key: `mls.cmp.${cmp}`, params },
      marks: ['mls-cmp'],
    },
    {
      state: { ...base, cmp, rule: verdict, final: null },
      narration: { key: `mls.rule.${model}.${perm}.${verdict}`, params },
      marks: [`${model}-${perm}`],
    },
    {
      state: { ...base, cmp, rule: verdict, final: verdict },
      narration: { key: finalKey, params },
      marks: [verdict === 'allow' ? 'mls-allow' : 'mls-deny'],
    },
  ];
}

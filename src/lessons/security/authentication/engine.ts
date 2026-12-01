import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Scheme = 'plain' | 'hash' | 'salted' | 'slow';
export const SCHEMES: Scheme[] = ['plain', 'hash', 'salted', 'slow'];
export type Attack = 'table' | 'guess';
export const ATTACKS: Attack[] = ['table', 'guess'];

export interface Input {
  scheme: Scheme;
  attack: Attack;
  mfa: boolean;
}

/** The attacker’s word list, tried in this order. */
export const DICTIONARY = [
  '123456',
  'password',
  'qwerty',
  'letmein',
  'dragon',
  'monkey',
  'iloveyou',
  'admin',
];
/** Work factor of the “slow” scheme: how many times the hash is applied. */
export const SLOW_ROUNDS = 1000;

export const ACCOUNTS: { name: string; password: string; salt: string }[] = [
  { name: 'alice', password: 'password', salt: 'a3f1' },
  { name: 'bob', password: 'password', salt: '7c0e' },
  { name: 'carol', password: 'letmein', salt: '19bd' },
  { name: 'dave', password: 'T9#kq!vL2x', salt: 'e42a' },
  { name: 'erin', password: 'qwerty', salt: '5d88' },
];

/** A toy 32-bit hash (FNV-1a). Fast and tiny — and NOT secure; real systems use bcrypt, scrypt or Argon2. */
export function toyHash(text: string, rounds = 1): string {
  let out = text;
  for (let r = 0; r < Math.max(1, rounds); r++) {
    let h = 0x811c9dc5;
    for (let i = 0; i < out.length; i++) {
      h ^= out.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    out = h.toString(16).padStart(8, '0');
  }
  return out;
}

const salted = (s: Scheme) => s === 'salted' || s === 'slow';
const rounds = (s: Scheme) => (s === 'slow' ? SLOW_ROUNDS : 1);
/** What the stolen database holds for one account under a scheme. */
export function stored(s: Scheme, a: (typeof ACCOUNTS)[number]): string {
  if (s === 'plain') return a.password;
  const h = toyHash(`${salted(s) ? a.salt : ''}:${a.password}`, rounds(s));
  return salted(s) ? `${a.salt}$${h}` : h;
}

export type Status = 'pending' | 'cracked' | 'safe';
export interface Row {
  name: string;
  stored: string;
  status: Status;
  /** Revealed only once the attacker has recovered it. */
  password: string | null;
}
export interface State {
  rows: readonly Row[];
  /** Hash applications the attacker has paid for so far (including every round of a slow hash). */
  hashes: number;
  cracked: number;
  /** Accounts the attacker can now log in to; null until the last step. */
  accessible: number | null;
  tableBuilt: boolean;
}

export const normalize = (i: Input): Input => ({
  scheme: SCHEMES.includes(i.scheme) ? i.scheme : 'plain',
  attack: ATTACKS.includes(i.attack) ? i.attack : 'table',
  mfa: Boolean(i.mfa),
});

/** Pure and deterministic. */
/** Same digit grouping as the metric cards (19,000). */
const num = (n: number) => n.toLocaleString('en-US');

export function simulate(raw: Input): Trace<State, StringKey> {
  const { scheme, attack, mfa } = normalize(raw);
  const steps: Step<State, StringKey>[] = [];
  let rows: Row[] = ACCOUNTS.map((a) => ({
    name: a.name,
    stored: stored(scheme, a),
    status: 'pending',
    password: null,
  }));
  let hashes = 0;
  let tableBuilt = false;
  const view = (accessible: number | null = null): State => ({
    rows,
    hashes,
    cracked: rows.filter((r) => r.status === 'cracked').length,
    accessible,
    tableBuilt,
  });
  const push = (
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
    acc: number | null = null,
  ) => steps.push({ state: view(acc), narration: { key, params }, marks });
  const set = (name: string, patch: Partial<Row>) => {
    rows = rows.map((r) => (r.name === name ? { ...r, ...patch } : r));
  };
  const R = rounds(scheme);
  const mark = { plain: 'plain', hash: 'hash', salted: 'salt', slow: 'slow' }[scheme];

  push('step.init', { n: ACCOUNTS.length }, [mark]);

  if (scheme === 'plain') {
    rows = rows.map((r, i) => ({ ...r, status: 'cracked', password: ACCOUNTS[i]!.password }));
    push('step.plain', { n: ACCOUNTS.length }, ['plain']);
  } else {
    const dups = ACCOUNTS.filter(
      (a, i) => ACCOUNTS.findIndex((b) => stored(scheme, b) === stored(scheme, a)) !== i,
    );
    if (dups.length > 0) {
      push('step.dups', { a: 'alice', b: 'bob' }, [mark]);
    }
    let sharedDictionary = false;
    let table: Map<string, string> | null = null;
    if (attack === 'table') {
      table = new Map(DICTIONARY.map((w) => [toyHash(`:${w}`), w]));
      hashes += DICTIONARY.length;
      tableBuilt = true;
      push('step.tableBuild', { n: DICTIONARY.length }, ['table-build']);
    }
    for (const a of ACCOUNTS) {
      if (table) {
        const hit = scheme === 'hash' ? table.get(stored(scheme, a)) : undefined;
        if (hit !== undefined) {
          set(a.name, { status: 'cracked', password: hit });
          push('step.tableHit', { user: a.name, pw: hit }, ['table-lookup']);
        } else {
          set(a.name, { status: 'safe' });
          push(
            scheme === 'hash'
              ? 'step.tableAbsent'
              : scheme === 'slow'
                ? 'step.tableSaltSlow'
                : 'step.tableSalt',
            { user: a.name, rounds: num(SLOW_ROUNDS) },
            ['table-lookup'],
          );
        }
      } else {
        let tries = 0;
        let found: string | null = null;
        for (const w of DICTIONARY) {
          tries++;
          const cand = toyHash(`${salted(scheme) ? a.salt : ''}:${w}`, R);
          if (`${salted(scheme) ? a.salt + '$' : ''}${cand}` === stored(scheme, a)) {
            found = w;
            break;
          }
        }
        // Without a salt one hashed copy of the dictionary serves every account, so it is paid for only once;
        // with a salt every account needs its own pass (the point of salting).
        let cost = tries * R;
        if (!salted(scheme)) {
          cost = sharedDictionary ? 0 : DICTIONARY.length * R;
          sharedDictionary = true;
        }
        hashes += cost;
        const shared = salted(scheme) ? '' : 'Shared';
        if (found !== null) {
          set(a.name, { status: 'cracked', password: found });
          push(
            `step.guessHit${shared}` as StringKey,
            { user: a.name, pw: found, tries, cost: num(cost) },
            ['guess'],
          );
        } else {
          set(a.name, { status: 'safe' });
          push(`step.guessFail${shared}` as StringKey, { user: a.name, tries, cost: num(cost) }, [
            'guess',
          ]);
        }
      }
    }
  }

  const cracked = rows.filter((r) => r.status === 'cracked').length;
  push('step.summary', { cracked, total: ACCOUNTS.length, hashes: num(hashes) }, []);
  const accessible = mfa ? 0 : cracked;
  // "with 0 passwords … 0 accounts" reads oddly: nothing cracked has its own sentence
  const loginKey: StringKey = mfa
    ? cracked
      ? 'step.loginMfa'
      : 'step.loginMfaNone'
    : cracked
      ? 'step.login'
      : 'step.loginNone';
  push(loginKey, { cracked, n: accessible }, ['login'], accessible);
  return steps;
}

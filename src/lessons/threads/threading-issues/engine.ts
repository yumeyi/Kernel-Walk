import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Five scripted walkthroughs of problems that only appear once a process has several threads.
 * The schedules are one plausible outcome; the narration says where timing could differ.
 */
export const SCENARIOS = ['fork', 'async', 'deferred', 'signal', 'tls'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase = 'setup' | 'event' | 'consequence' | 'takeaway';
export const PHASES: Phase[] = ['setup', 'event', 'consequence', 'takeaway'];

export type ThreadState = 'running' | 'blocked' | 'dead' | 'absent';
export interface Var {
  name: string;
  value: string;
}
export interface ThreadView {
  name: string;
  state: ThreadState;
  badge: StringKey | null;
  vars: Var[];
}
export interface ProcView {
  name: string;
  threads: ThreadView[];
  vars: Var[];
}
export interface State {
  phase: Phase;
  procs: ProcView[];
  output: string[];
}

type Trc = Trace<State, StringKey, string>;

const th = (
  name: string,
  state: ThreadState = 'running',
  badge: StringKey | null = null,
  vars: Var[] = [],
): ThreadView => ({
  name,
  state,
  badge,
  vars,
});
const proc = (name: string, threads: ThreadView[], vars: Var[] = []): ProcView => ({
  name,
  threads,
  vars,
});

class Script {
  steps: Step<State, StringKey, string>[] = [];
  s: State;
  constructor(procs: ProcView[]) {
    this.s = { phase: 'setup', procs, output: [] };
  }
  /** `change` returns the new state from a copy of the old one; earlier states are never mutated. */
  step(
    key: StringKey,
    marks: string[],
    phase: Phase,
    change: (s: State) => Partial<State>,
    params: Record<string, string | number> = {},
  ) {
    this.s = { ...this.s, phase, ...change(this.s) };
    this.steps.push({ state: this.s, narration: { key, params }, marks });
  }
}

/** Replace one thread / one variable by name, returning new objects. */
const withThread = (s: State, p: number, name: string, patch: Partial<ThreadView>): ProcView[] =>
  s.procs.map((pr, i) =>
    i !== p
      ? pr
      : { ...pr, threads: pr.threads.map((t) => (t.name === name ? { ...t, ...patch } : t)) },
  );
const withVar = (vars: Var[], name: string, value: string): Var[] => {
  const has = vars.some((v) => v.name === name);
  return has
    ? vars.map((v) => (v.name === name ? { ...v, value } : v))
    : [...vars, { name, value }];
};
const withProcVar = (s: State, p: number, name: string, value: string): ProcView[] =>
  s.procs.map((pr, i) => (i === p ? { ...pr, vars: withVar(pr.vars, name, value) } : pr));
const withThreadVar = (
  s: State,
  p: number,
  tname: string,
  name: string,
  value: string,
): ProcView[] =>
  s.procs.map((pr, i) =>
    i !== p
      ? pr
      : {
          ...pr,
          threads: pr.threads.map((t) =>
            t.name === tname ? { ...t, vars: withVar(t.vars, name, value) } : t,
          ),
        },
  );

function fork(): Trc {
  const sc = new Script([proc('P1', [th('main')])]);
  sc.step('fork.start', ['main'], 'setup', () => ({}));
  sc.step('fork.create', ['create'], 'setup', (s) => ({
    procs: s.procs.map((p) => ({ ...p, threads: [...p.threads, th('T1')] })),
  }));
  sc.step('fork.lock', ['lock'], 'setup', (s) => ({
    procs: withProcVar(
      { ...s, procs: withThread(s, 0, 'T1', { badge: 'badge.holdsLock' }) },
      0,
      'mutex m',
      'locked by T1',
    ),
  }));
  sc.step('fork.fork', ['fork'], 'event', (s) => ({
    procs: [
      ...s.procs,
      proc(
        'P2',
        [th('main'), th('T1', 'absent')],
        [{ name: 'mutex m', value: 'locked by T1 (gone!)' }],
      ),
    ],
  }));
  sc.step('fork.hazard', ['child'], 'consequence', (s) => ({
    procs: s.procs.map((p, i) =>
      i === 1
        ? {
            ...p,
            threads: p.threads.map((t) =>
              t.name === 'main' ? { ...t, badge: 'badge.risky' as StringKey } : t,
            ),
          }
        : p,
    ),
  }));
  sc.step('fork.exec', ['exec'], 'consequence', (s) => ({
    procs: s.procs.map((p, i) =>
      i === 1 ? proc('P2', [th('main', 'running', 'badge.newImage')], []) : p,
    ),
    output: [...s.output, 'hello from the new program'],
  }));
  sc.step('fork.end', ['wait'], 'takeaway', (s) => ({
    procs: s.procs.map((p, i) =>
      i === 1
        ? { ...p, threads: p.threads.map((t) => ({ ...t, state: 'dead' as const, badge: null })) }
        : p,
    ),
  }));
  return sc.steps;
}

const acct = (a: number, b: number, lock: string): Var[] => [
  { name: 'a', value: String(a) },
  { name: 'b', value: String(b) },
  { name: 'lock', value: lock },
];

function cancelAsync(): Trc {
  const sc = new Script([proc('P1', [th('main')], acct(100, 100, 'free'))]);
  sc.step('async.start', ['main'], 'setup', () => ({}));
  sc.step('async.type', ['type'], 'setup', (s) => ({
    procs: s.procs.map((p) => ({
      ...p,
      threads: [...p.threads, th('T1', 'running', 'badge.async')],
    })),
  }));
  sc.step('async.lock', ['lock'], 'setup', (s) => ({
    procs: withProcVar(s, 0, 'lock', 'held by T1'),
  }));
  sc.step('async.debit', ['debit'], 'setup', (s) => ({ procs: withProcVar(s, 0, 'a', '90') }));
  sc.step('async.cancel', ['cancel'], 'event', (s) => ({
    procs: withThread(s, 0, 'T1', { state: 'dead', badge: null }),
  }));
  // the credit line never ran: nothing is highlighted
  sc.step('async.broken', [], 'consequence', () => ({}));
  sc.step('async.hang', ['relock'], 'takeaway', (s) => ({
    procs: withThread(s, 0, 'main', { state: 'blocked', badge: 'badge.waitsForever' }),
  }));
  return sc.steps;
}

function cancelDeferred(): Trc {
  const sc = new Script([proc('P1', [th('main')], acct(100, 100, 'free'))]);
  sc.step('deferred.start', ['main'], 'setup', () => ({}));
  sc.step('deferred.create', ['create'], 'setup', (s) => ({
    procs: s.procs.map((p) => ({
      ...p,
      threads: [...p.threads, th('T1', 'running', 'badge.deferred')],
    })),
  }));
  sc.step('deferred.lock', ['lock'], 'setup', (s) => ({
    procs: withProcVar(s, 0, 'lock', 'held by T1'),
  }));
  sc.step('deferred.debit', ['debit'], 'setup', (s) => ({ procs: withProcVar(s, 0, 'a', '90') }));
  sc.step('deferred.cancel', ['cancel', 'join'], 'event', (s) => {
    const pending = withThread(s, 0, 'T1', { badge: 'badge.cancelPending' });
    return {
      procs: withThread({ ...s, procs: pending }, 0, 'main', {
        state: 'blocked',
        badge: 'badge.joining',
      }),
    };
  });
  sc.step('deferred.credit', ['credit'], 'consequence', (s) => ({
    procs: withProcVar(s, 0, 'b', '110'),
  }));
  sc.step('deferred.unlock', ['unlock'], 'consequence', (s) => ({
    procs: withProcVar(s, 0, 'lock', 'free'),
  }));
  sc.step('deferred.point', ['point'], 'consequence', (s) => ({
    procs: withThread(s, 0, 'T1', { state: 'dead', badge: null }),
  }));
  sc.step('deferred.end', ['join'], 'takeaway', (s) => ({
    procs: withThread(s, 0, 'main', { state: 'running', badge: null }),
  }));
  return sc.steps;
}

function signal(): Trc {
  const sc = new Script([proc('P1', [th('main')], [{ name: 'SIGUSR1', value: 'handler()' }])]);
  sc.step('signal.start', ['main', 'handler'], 'setup', () => ({}));
  sc.step('signal.mask', ['mask'], 'setup', (s) => ({
    procs: withThread(s, 0, 'main', { badge: 'badge.blocked' }),
  }));
  sc.step('signal.create', ['create'], 'setup', (s) => ({
    procs: s.procs.map((p) => ({
      ...p,
      threads: [
        ...p.threads,
        th('T1', 'running', 'badge.blocked'),
        th('T2', 'running', 'badge.blocked'),
      ],
    })),
  }));
  sc.step('signal.unblock', ['unblock'], 'setup', (s) => ({
    procs: withThread(s, 0, 'T2', { badge: 'badge.accepts' }),
  }));
  sc.step('signal.kill', ['kill', 'handler'], 'event', (s) => ({
    procs: withThread(s, 0, 'T2', { badge: 'badge.ranHandler' }),
    output: [...s.output, 'T2 handled'],
  }));
  sc.step('signal.tkill', ['tkill'], 'consequence', (s) => ({
    procs: withThread(s, 0, 'T1', { badge: 'badge.pending' }),
  }));
  sc.step('signal.end', [], 'takeaway', () => ({})); // a summary: no code runs
  return sc.steps;
}

function tls(): Trc {
  const sc = new Script([proc('P1', [th('main')], [{ name: 'shared_err', value: '0' }])]);
  sc.step('tls.start', ['main'], 'setup', (s) => ({
    procs: s.procs.map((p) => ({
      ...p,
      threads: [
        ...p.threads,
        th('T1', 'running', null, [{ name: 'tls_err', value: '0' }]),
        th('T2', 'running', null, [{ name: 'tls_err', value: '0' }]),
      ],
    })),
  }));
  sc.step(
    'tls.write1',
    ['write'],
    'event',
    (s) => ({
      procs: withThreadVar(
        { ...s, procs: withProcVar(s, 0, 'shared_err', '1') },
        0,
        'T1',
        'tls_err',
        '1',
      ),
    }),
    { n: 1 },
  );
  sc.step(
    'tls.write2',
    ['write'],
    'event',
    (s) => ({
      procs: withThreadVar(
        { ...s, procs: withProcVar(s, 0, 'shared_err', '2') },
        0,
        'T2',
        'tls_err',
        '2',
      ),
    }),
    { n: 2 },
  );
  sc.step('tls.read1', ['read'], 'consequence', (s) => ({
    output: [...s.output, 'T1: shared=2 tls=1'],
  }));
  sc.step('tls.read2', ['read'], 'consequence', (s) => ({
    output: [...s.output, 'T2: shared=2 tls=2'],
  }));
  sc.step('tls.end', [], 'takeaway', () => ({})); // a summary: no code runs
  return sc.steps;
}

export function simulate(scenario: ScenarioId = 'fork'): Trc {
  switch (scenario) {
    case 'async':
      return cancelAsync();
    case 'deferred':
      return cancelDeferred();
    case 'signal':
      return signal();
    case 'tls':
      return tls();
    default:
      return fork();
  }
}

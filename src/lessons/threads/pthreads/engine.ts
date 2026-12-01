import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Scripted walkthroughs of the Pthreads life cycle. The schedules are one plausible outcome —
 * real timing varies from run to run, which is exactly why the `&i` scenario is a bug.
 */
export const SCENARIOS = ['basic', 'bug', 'fix', 'detach'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase = 'start' | 'create' | 'run' | 'join' | 'exit';
export const PHASES: Phase[] = ['start', 'create', 'run', 'join', 'exit'];

/** none → ready → running → finished (zombie until joined) → reaped; detached threads clean up by themselves. */
export type WorkerState =
  'none' | 'ready' | 'running' | 'finished' | 'reaped' | 'detached' | 'killed';

export interface Worker {
  name: string;
  state: WorkerState;
  /** What was passed as the start-routine argument. */
  arg: string;
  /** The value the thread read through its argument. */
  seen: number | null;
  /** The value the thread returned (visible to pthread_join). */
  result: number | null;
}

export interface State {
  phase: Phase;
  main: 'running' | 'joining' | 'exited';
  joinTarget: string | null;
  /** Whether `int i` exists in this scenario's main stack frame. */
  hasI: boolean;
  /** Main's loop variable `i`. */
  i: number | null;
  /** The argument array `slot[]` (fix scenario). */
  slots: (number | null)[];
  workers: Worker[];
  output: string[];
  /** False once the process has called exit(). */
  alive: boolean;
}

const worker = (name: string): Worker => ({
  name,
  state: 'none',
  arg: '',
  seen: null,
  result: null,
});

const initial = (names: string[], slots = 0, hasI = true): State => ({
  phase: 'start',
  main: 'running',
  joinTarget: null,
  hasI,
  i: null,
  slots: Array(slots).fill(null),
  workers: names.map(worker),
  output: [],
  alive: true,
});

class Script {
  steps: Step<State, StringKey, string>[] = [];
  s: State;
  constructor(init: State) {
    this.s = init;
  }
  /** Apply `patch` to a copy of the state, then record the step (earlier states are never mutated). */
  step(
    key: StringKey,
    marks: string[],
    patch: (s: State) => Partial<State>,
    params: Record<string, string | number> = {},
  ) {
    this.s = { ...this.s, ...patch(this.s) };
    this.steps.push({ state: this.s, narration: { key, params }, marks });
  }
}

const setWorker = (s: State, idx: number, patch: Partial<Worker>) =>
  s.workers.map((w, k) => (k === idx ? { ...w, ...patch } : w));

function basic(): Trace<State, StringKey, string> {
  const sc = new Script(initial(['T0', 'T1']));
  sc.step('basic.start', ['main'], () => ({}));
  sc.step(
    'basic.create',
    ['create'],
    (s) => ({ phase: 'create', i: 0, workers: setWorker(s, 0, { state: 'ready', arg: '3' }) }),
    { n: 0, v: 3 },
  );
  sc.step(
    'basic.create',
    ['create'],
    (s) => ({ i: 1, workers: setWorker(s, 1, { state: 'ready', arg: '4' }) }),
    { n: 1, v: 4 },
  );
  sc.step(
    'basic.join',
    ['join'],
    (s) => ({
      phase: 'join',
      i: 0,
      main: 'joining',
      joinTarget: 'T0',
      workers: s.workers.map((w) => ({ ...w, state: 'running' as const })),
    }),
    { n: 0 },
  );
  sc.step(
    'basic.compute',
    ['read-arg', 'return'],
    (s) => ({
      phase: 'run',
      workers: setWorker(s, 0, { state: 'finished', seen: 3, result: 9 }),
    }),
    { n: 0, v: 3, r: 9 },
  );
  sc.step(
    'basic.joined',
    ['join', 'print'],
    (s) => ({
      phase: 'join',
      i: 0,
      main: 'running',
      joinTarget: null,
      workers: setWorker(s, 0, { state: 'reaped' }),
      output: [...s.output, 'worker 0 returned 9'],
    }),
    { n: 0, r: 9 },
  );
  sc.step(
    'basic.compute',
    ['read-arg', 'return'],
    (s) => ({
      phase: 'run',
      workers: setWorker(s, 1, { state: 'finished', seen: 4, result: 16 }),
    }),
    { n: 1, v: 4, r: 16 },
  );
  sc.step(
    'basic.joinNow',
    ['join', 'print'],
    (s) => ({
      phase: 'join',
      i: 1,
      workers: setWorker(s, 1, { state: 'reaped' }),
      output: [...s.output, 'worker 1 returned 16'],
    }),
    { n: 1, r: 16 },
  );
  sc.step('basic.exit', ['exit'], () => ({ phase: 'exit', i: null, main: 'exited', alive: false }));
  return sc.steps;
}

function shared(buggy: boolean): Trace<State, StringKey, string> {
  const p = buggy ? 'bug' : 'fix';
  const sc = new Script(initial(['T0', 'T1', 'T2'], buggy ? 0 : 3));
  sc.step(`${p}.start` as StringKey, ['main'], () => ({}));
  for (let k = 0; k < 3; k++) {
    if (!buggy)
      sc.step(
        'fix.slot',
        ['loop', 'slot'],
        (s) => ({
          phase: 'create',
          i: k,
          slots: s.slots.map((v, j) => (j === k ? k : v)),
        }),
        { i: k },
      );
    else sc.step('bug.loop', ['loop'], () => ({ phase: 'create', i: k }), { i: k });
    sc.step(
      `${p}.create` as StringKey,
      ['create'],
      (s) => ({ workers: setWorker(s, k, { state: 'ready', arg: buggy ? '&i' : `&slot[${k}]` }) }),
      { n: k, i: k },
    );
  }
  if (buggy) sc.step('bug.loopEnd', ['loop'], () => ({ i: 3 }), { i: 3 });
  // the fix's loop variable is local to the loop: after it ends there is no i to show
  else sc.step('fix.loopEnd', ['loop'], () => ({ hasI: false }), {});
  sc.step(`${p}.join` as StringKey, ['join'], (s) => ({
    phase: 'join',
    main: 'joining',
    joinTarget: 'T0',
    workers: s.workers.map((w) => ({ ...w, state: 'running' as const })),
  }));
  for (let k = 0; k < 3; k++) {
    const v = buggy ? 3 : k;
    sc.step(
      `${p}.read` as StringKey,
      ['read-arg', 'print'],
      // T{k} finishes and main's pthread_join(T{k}) returns at once, so main moves on to the next.
      (s) => ({
        phase: 'run',
        workers: setWorker(s, k, { state: 'reaped', seen: v }),
        main: k < 2 ? ('joining' as const) : ('running' as const),
        joinTarget: k < 2 ? `T${k + 1}` : null,
        output: [...s.output, `thread ${v}`],
      }),
      { n: k, v },
    );
  }
  // every join has returned by now: only main's return is left
  sc.step(`${p}.end` as StringKey, ['exit'], (s) => ({
    phase: 'exit',
    main: 'exited',
    joinTarget: null,
    alive: false,
    workers: s.workers.map((w) => ({ ...w, state: 'reaped' as const })),
  }));
  return sc.steps;
}

function detach(): Trace<State, StringKey, string> {
  const sc = new Script(initial(['T0'], 0, false));
  sc.step('detach.start', ['main'], () => ({}));
  sc.step('detach.create', ['create'], (s) => ({
    phase: 'create',
    workers: setWorker(s, 0, { state: 'running', arg: 'NULL' }),
  }));
  sc.step('detach.detach', ['detach'], (s) => ({
    workers: setWorker(s, 0, { state: 'detached' }),
  }));
  sc.step('detach.print', ['print-main'], (s) => ({
    phase: 'run',
    output: [...s.output, 'main: done'],
  }));
  sc.step('detach.exit', ['exit'], (s) => ({
    phase: 'exit',
    main: 'exited',
    alive: false,
    workers: setWorker(s, 0, { state: 'killed' }),
  }));
  sc.step('detach.fix', ['exit'], () => ({}));
  return sc.steps;
}

export function simulate(scenario: ScenarioId = 'basic'): Trace<State, StringKey, string> {
  switch (scenario) {
    case 'bug':
      return shared(true);
    case 'fix':
      return shared(false);
    case 'detach':
      return detach();
    default:
      return basic();
  }
}

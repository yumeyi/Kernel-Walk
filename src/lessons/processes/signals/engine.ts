import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['default', 'handler', 'blocked', 'kill'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Sig =
  | 'SIGINT'
  | 'SIGTERM'
  | 'SIGKILL'
  | 'SIGSEGV'
  | 'SIGCHLD'
  | 'SIGUSR1'
  | 'SIGCONT'
  | 'SIGSTOP'
  | 'SIGTSTP';
export type Disposition = 'default' | 'handler' | 'ignore';
export type Phase = 'running' | 'generate' | 'deliver' | 'done';
export const PHASES: Phase[] = ['running', 'generate', 'deliver', 'done'];

/** Linux/x86-64 signal numbers. */
export const SIGNALS: {
  name: Sig;
  num: number;
  action: 'terminate' | 'core' | 'ignore' | 'stop' | 'continue';
  catchable: boolean;
}[] = [
  { name: 'SIGINT', num: 2, action: 'terminate', catchable: true },
  { name: 'SIGKILL', num: 9, action: 'terminate', catchable: false },
  { name: 'SIGUSR1', num: 10, action: 'terminate', catchable: true },
  { name: 'SIGSEGV', num: 11, action: 'core', catchable: true },
  { name: 'SIGTERM', num: 15, action: 'terminate', catchable: true },
  { name: 'SIGCHLD', num: 17, action: 'ignore', catchable: true },
  { name: 'SIGCONT', num: 18, action: 'continue', catchable: true },
  { name: 'SIGSTOP', num: 19, action: 'stop', catchable: false },
  { name: 'SIGTSTP', num: 20, action: 'stop', catchable: true },
];

export interface State {
  phase: Phase;
  alive: boolean;
  /** Per-signal disposition. */
  dispo: Partial<Record<Sig, Disposition>>;
  /** Signals the process blocks (signal mask). */
  mask: Sig[];
  /** Signals that were sent but not yet delivered. */
  pending: Sig[];
  /** True while a handler function is running. */
  inHandler: boolean;
  /**
   * What the program is doing: computing (busyloop.c), in main() before its loop, asleep in the
   * pause() loop (sigdemo.c), in a handler, killed (`ended`) or returned from main (`exited`).
   */
  doing: 'compute' | 'main' | 'pause' | 'handler' | 'ended' | 'exited';
  /** Times the handler ran. */
  handled: number;
  /** Last message printed by the program or the shell. */
  output: string[];
}

interface Scripted {
  key: StringKey;
  mark: string;
  phase: Phase;
  patch: Partial<State> | ((s: State) => Partial<State>);
}

const base = (scenario: ScenarioId): State => ({
  phase: 'running',
  alive: true,
  dispo: {},
  mask: [],
  pending: [],
  inHandler: false,
  doing: scenario === 'default' ? 'compute' : 'main',
  handled: 0,
  output: [],
});

const SCRIPTS: Record<ScenarioId, Scripted[]> = {
  default: [
    { key: 'def.running', mark: 'loop', phase: 'running', patch: {} },
    { key: 'def.press', mark: 'ctrl-c', phase: 'generate', patch: { pending: ['SIGINT'] } },
    { key: 'def.deliver', mark: 'deliver', phase: 'deliver', patch: { pending: [] } },
    {
      key: 'def.terminate',
      mark: 'terminate',
      phase: 'done',
      patch: { alive: false, doing: 'ended', output: ['^C'] },
    },
  ],
  handler: [
    {
      key: 'hand.install',
      mark: 'install',
      phase: 'running',
      patch: { dispo: { SIGINT: 'handler' } },
    },
    // by the main loop sigdemo.c has installed its SIGUSR1 handler too
    {
      key: 'hand.running',
      mark: 'loop',
      phase: 'running',
      patch: { dispo: { SIGINT: 'handler', SIGUSR1: 'handler' }, doing: 'pause' },
    },
    { key: 'hand.press', mark: 'ctrl-c', phase: 'generate', patch: { pending: ['SIGINT'] } },
    {
      key: 'hand.deliver',
      mark: 'deliver',
      phase: 'deliver',
      patch: { pending: [], inHandler: true, doing: 'handler', mask: ['SIGINT'] },
    },
    {
      key: 'hand.run',
      mark: 'handler',
      phase: 'deliver',
      // the terminal echoes ^C, then the handler writes its message
      patch: (s) => ({ handled: s.handled + 1, output: ['^C', 'got SIGINT, cleaning up'] }),
    },
    {
      key: 'hand.return',
      mark: 'loop',
      phase: 'running',
      // pause() returns -1 (EINTR); the loop condition now sees got_sigint
      patch: { inHandler: false, doing: 'main', mask: [] },
    },
    {
      key: 'hand.again',
      mark: 'main-return',
      phase: 'done',
      patch: { alive: false, doing: 'exited' },
    },
  ],
  blocked: [
    {
      key: 'blk.block',
      mark: 'block',
      phase: 'running',
      // both handlers are installed before the mask is set
      patch: { dispo: { SIGINT: 'handler', SIGUSR1: 'handler' }, mask: ['SIGUSR1'] },
    },
    { key: 'blk.send1', mark: 'send', phase: 'generate', patch: { pending: ['SIGUSR1'] } },
    { key: 'blk.send2', mark: 'send2', phase: 'generate', patch: {} },
    { key: 'blk.pending', mark: 'send2', phase: 'generate', patch: {} },
    {
      key: 'blk.unblock',
      mark: 'unblock',
      phase: 'deliver',
      patch: { mask: ['SIGUSR1'], pending: [], inHandler: true, doing: 'handler' },
    },
    {
      key: 'blk.run',
      mark: 'usr1-handler',
      phase: 'deliver',
      patch: (s) => ({ handled: s.handled + 1 }),
    },
    {
      key: 'blk.done',
      mark: 'usr1-print',
      phase: 'done',
      patch: { mask: [], inHandler: false, doing: 'main', output: ['SIGUSR1 handled 1 time(s)'] },
    },
  ],
  kill: [
    {
      key: 'kill.try',
      mark: 'install-kill',
      phase: 'running',
      patch: { dispo: { SIGINT: 'handler', SIGUSR1: 'handler' } },
    },
    {
      key: 'kill.fail',
      mark: 'kill-fail',
      phase: 'running',
      patch: { output: ['sigaction(SIGKILL): Invalid argument'] },
    },
    { key: 'kill.send', mark: 'sigkill', phase: 'generate', patch: { pending: ['SIGKILL'] } },
    { key: 'kill.deliver', mark: 'deliver', phase: 'deliver', patch: { pending: [] } },
    {
      key: 'kill.dead',
      mark: 'terminate',
      phase: 'done',
      patch: {
        alive: false,
        doing: 'ended',
        output: ['sigaction(SIGKILL): Invalid argument', 'Killed'],
      },
    },
  ],
};

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  let s = base(scenario);
  const steps: Step<State, StringKey>[] = [
    { state: s, narration: { key: `init.${scenario}` as StringKey }, marks: ['init'] },
  ];
  for (const sc of SCRIPTS[scenario]) {
    const patch = typeof sc.patch === 'function' ? sc.patch(s) : sc.patch;
    s = { ...s, ...patch, phase: sc.phase };
    steps.push({ state: s, narration: { key: sc.key }, marks: [sc.mark] });
  }
  return steps;
}

/** Standard (non-real-time) signals are not queued: several identical pending signals collapse into one. */
export function addPending(pending: Sig[], sig: Sig): Sig[] {
  return pending.includes(sig) ? pending : [...pending, sig];
}

/** What happens when `sig` is delivered, given the process’s disposition table and mask. */
export function outcome(
  sig: Sig,
  dispo: Partial<Record<Sig, Disposition>>,
  mask: Sig[],
):
  'pending' | 'handler' | 'ignored' | 'terminate' | 'core' | 'stop' | 'continue' | 'ignoreDefault' {
  const info = SIGNALS.find((x) => x.name === sig)!;
  if (info.catchable && mask.includes(sig)) return 'pending'; // SIGKILL and SIGSTOP can never be blocked
  const d = dispo[sig] ?? 'default';
  if (info.catchable && d === 'handler') return 'handler';
  if (info.catchable && d === 'ignore') return 'ignored';
  return info.action === 'ignore' ? 'ignoreDefault' : info.action;
}

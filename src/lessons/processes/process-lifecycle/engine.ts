import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import { FILE } from './code';
import type { StringKey } from './strings';

export const SCENARIOS = ['loop', 'execwait', 'zombie', 'orphan'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type PState = 'running' | 'waiting' | 'zombie';
export interface Proc {
  pid: number;
  ppid: number;
  prog: string;
  state: PState;
  status: number | null;
}
export interface State {
  procs: Proc[];
  /** Everything printed so far, in order, as `pid:text`. */
  output: string[];
  /** Total fork() calls so far. */
  forks: number;
  /** Process that acted in the last step. */
  last: number | null;
}

export const LIMITS = { maxLoop: 4, maxProcs: 32 } as const;
export const INIT = 1;

/** Operations of the scripted programs. */
type Op =
  | { op: 'fork'; p: number }
  | { op: 'exec'; p: number; prog: string }
  | { op: 'exit'; p: number; status: number; mark?: string }
  | { op: 'wait'; p: number }
  | { op: 'print'; p: number; text: string; mark?: string }
  | { op: 'note'; key: StringKey; p?: number };

const bin = (n: number) =>
  Math.min(LIMITS.maxLoop, Math.max(0, Number.isFinite(n) ? Math.round(n) : 0));

/** Order in which the loop scenario forks: iteration by iteration, each existing process in pid order. */
export function loopScript(n: number): Op[] {
  const ops: Op[] = [];
  let pids = [100];
  let next = 101;
  for (let i = 0; i < bin(n); i++) {
    const created: number[] = [];
    for (const p of pids) {
      ops.push({ op: 'fork', p });
      created.push(next++);
    }
    pids = [...pids, ...created];
  }
  for (const p of pids) ops.push({ op: 'print', p, text: 'hello' });
  return ops;
}

const SCRIPTS: Record<Exclude<ScenarioId, 'loop'>, Op[]> = {
  execwait: [
    { op: 'fork', p: 100 },
    { op: 'wait', p: 100 },
    { op: 'exec', p: 101, prog: 'ls' },
    // ls prints and exits inside the replaced image; in minishell.c that is the exec line, and the
    // parent's waitpid() returns.
    { op: 'print', p: 101, text: 'file1 file2', mark: 'exec' },
    { op: 'exit', p: 101, status: 0, mark: 'wait' },
    { op: 'note', key: 'note.afterWait', p: 100 },
    // the parent's printf on the WIFEXITED line
    { op: 'print', p: 100, text: 'child exited with 0', mark: 'end' },
  ],
  zombie: [
    { op: 'fork', p: 100 },
    { op: 'exit', p: 101, status: 7 },
    { op: 'note', key: 'note.zombieStays', p: 101 },
    { op: 'print', p: 100, text: 'parent busy; the child is a zombie (ps shows Z)' },
    { op: 'wait', p: 100 },
    { op: 'print', p: 100, text: 'status 7', mark: 'status' },
  ],
  orphan: [
    { op: 'fork', p: 100 },
    { op: 'print', p: 101, text: 'child: working' },
    { op: 'exit', p: 100, status: 0 },
    { op: 'print', p: 101, text: 'child: parent is now 1', mark: 'print-ppid' },
    { op: 'exit', p: 101, status: 0, mark: 'child-exit' },
  ],
};

export function simulate(scenario: ScenarioId, loopN = 2): Trace<State, StringKey> {
  const n = bin(loopN);
  // the name the Code tab compiles it to (-o forkloop, …); minishell.c is the shell itself
  const prog = scenario === 'execwait' ? 'shell' : FILE[scenario].replace(/\.c$/, '');
  let s: State = {
    procs: [
      { pid: INIT, ppid: 0, prog: 'init', state: 'running', status: null },
      { pid: 100, ppid: INIT, prog, state: 'running', status: null },
    ],
    output: [],
    forks: 0,
    last: null,
  };
  const steps: Step<State, StringKey>[] = [];
  let nextPid = 101;
  const push = (key: StringKey, mark: string, patch: Partial<State>, params: Params = {}) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params: { n, ...params } }, marks: [mark] });
  };
  const get = (pid: number) => s.procs.find((x) => x.pid === pid);
  const set = (pid: number, patch: Partial<Proc>) =>
    s.procs.map((x) => (x.pid === pid ? { ...x, ...patch } : x));
  const children = (pid: number) => s.procs.filter((x) => x.ppid === pid);
  const remove = (pid: number) => s.procs.filter((x) => x.pid !== pid);

  push(`init.${scenario}` as StringKey, 'init', { last: 100 });
  const ops = scenario === 'loop' ? loopScript(n) : SCRIPTS[scenario];
  for (const o of ops) {
    if (s.procs.length > LIMITS.maxProcs + 1) break;
    if (o.op === 'note') {
      push(
        o.key,
        o.key === 'note.zombieStays' ? 'sleep' : 'wait',
        { last: o.p ?? null },
        { p: o.p ?? 0 },
      );
      continue;
    }
    const p = get(o.p);
    if (!p) continue;
    if (o.op === 'fork') {
      const c = nextPid++;
      push(
        'op.fork',
        'fork',
        {
          procs: [
            ...s.procs,
            { pid: c, ppid: p.pid, prog: p.prog, state: 'running', status: null },
          ],
          forks: s.forks + 1,
          last: p.pid,
        },
        { p: p.pid, c },
      );
    } else if (o.op === 'exec') {
      push(
        'op.exec',
        'exec',
        { procs: set(p.pid, { prog: o.prog }), last: p.pid },
        { p: p.pid, prog: o.prog },
      );
    } else if (o.op === 'print') {
      push(
        'op.print',
        o.mark ?? 'print',
        // i18n-ok: program output "<pid>: <text>", not a label
        { output: [...s.output, `${p.pid}: ${o.text}`], last: p.pid },
        { p: p.pid, text: o.text },
      );
    } else if (o.op === 'wait') {
      const z = children(p.pid).find((c) => c.state === 'zombie');
      if (z) {
        push(
          'op.waitReap',
          'wait',
          { procs: remove(z.pid), last: p.pid },
          { p: p.pid, c: z.pid, status: z.status ?? 0 },
        );
      } else if (children(p.pid).length > 0) {
        push(
          'op.waitBlock',
          'wait',
          { procs: set(p.pid, { state: 'waiting' }), last: p.pid },
          { p: p.pid },
        );
      } else {
        push('op.waitNone', 'wait', { last: p.pid }, { p: p.pid });
      }
    } else {
      // exit: become a zombie, hand children to init, wake or notify the parent
      let procs = s.procs.map((x) =>
        x.pid === p.pid
          ? { ...x, state: 'zombie' as PState, status: o.status }
          : x.ppid === p.pid
            ? { ...x, ppid: INIT }
            : x,
      );
      procs = procs.filter((x) => x.pid === p.pid || !(x.state === 'zombie' && x.ppid === INIT));
      const orphans = s.procs.filter((x) => x.ppid === p.pid && x.pid !== p.pid).map((x) => x.pid);
      const parent = s.procs.find((x) => x.pid === p.ppid);
      if (parent && parent.state === 'waiting') {
        procs = procs
          .filter((x) => x.pid !== p.pid)
          .map((x) => (x.pid === parent.pid ? { ...x, state: 'running' as PState } : x));
        push(
          'op.exitWake',
          o.mark ?? 'exit',
          { procs, last: p.pid },
          { p: p.pid, parent: parent.pid, status: o.status },
        );
      } else if (p.ppid === INIT) {
        // init reaps its children as soon as they die
        push(
          orphans.length ? 'op.exitInitOrphans' : 'op.exitInit',
          o.mark ?? 'exit',
          { procs: procs.filter((x) => x.pid !== p.pid), last: p.pid },
          { p: p.pid, status: o.status, orphans },
        );
      } else {
        push(
          orphans.length ? 'op.exitOrphan' : 'op.exitZombie',
          o.mark ?? 'exit',
          { procs, last: p.pid },
          { p: p.pid, parent: p.ppid, status: o.status, orphans },
        );
      }
    }
  }
  // The loop scenario stops before the wait() loop and exit, so every process is still alive.
  push(
    scenario === 'loop'
      ? 'step.endLoop'
      : s.procs.length === 1
        ? 'step.end.none' // only init is left (orphan): nothing to point at
        : 'step.end',
    'end',
    { last: null },
    {
      n: s.procs.length - 1,
    },
  );
  return steps;
}

/** Number of processes the fork loop creates in total, including the original: 2^n. */
export const loopProcessCount = (n: number) => 2 ** bin(n);
export const countZombies = (s: State) => s.procs.filter((p) => p.state === 'zombie').length;

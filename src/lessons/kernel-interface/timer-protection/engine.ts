import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mode = 'none' | 'timer' | 'hack';
export const MODES: Mode[] = ['none', 'timer', 'hack'];
export const PROCS = ['A', 'B', 'C'] as const;
/** B and C need this many ticks of CPU; A loops forever. */
export const WORK = [Infinity, 3, 4] as const;
export const LIMITS = { maxTicks: 24, maxQuantum: 6 } as const;

export interface State {
  mode: Mode;
  /** Which process owns the CPU right now (null while the OS handles an event). */
  running: number | null;
  /** True while the kernel handles an interrupt/fault. */
  os: boolean;
  /** Ticks left on the hardware timer. */
  counter: number | null;
  remaining: number[];
  alive: boolean[];
  /** The process that was on the CPU in each elapsed tick. */
  timeline: number[];
  /** The OS never got the CPU back: other processes are starved. */
  starved: boolean;
}

/**
 * Nothing is left to run: the last process exited and the OS idles without reloading the timer, so
 * the counter is shown as stopped rather than as the value it was left at (Fix16 L-U02-03).
 */
export function timerStopped(s: State): boolean {
  return s.counter !== null && s.running === null && !s.alive.some(Boolean);
}

export function normalizeQuantum(q: number): number {
  return Math.min(LIMITS.maxQuantum, Math.max(1, Number.isFinite(q) ? Math.round(q) : 2));
}

export function simulate(mode: Mode, quantumRaw: number): Trace<State, StringKey> {
  const q = normalizeQuantum(quantumRaw);
  const steps: Step<State, StringKey>[] = [];
  let s: State = {
    mode,
    running: 0,
    os: false,
    counter: mode === 'none' ? null : q,
    remaining: [Infinity, 3, 4],
    alive: [true, true, true],
    timeline: [],
    starved: false,
  };
  const push = (
    key: StringKey,
    marks: string[],
    patch: Partial<State>,
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({
      state: s,
      narration: { key, params: { q, t: s.timeline.length, ...params } },
      marks,
    });
  };
  const next = (from: number, alive: readonly boolean[] = s.alive): number | null => {
    for (let k = 1; k <= PROCS.length; k++) {
      const c = (from + k) % PROCS.length;
      if (alive[c]) return c;
    }
    return null;
  };
  const doneOthers = () => s.remaining[1]! <= 0 && s.remaining[2]! <= 0;

  // With a timer, the opening step is the kernel loading it before the first dispatch.
  // The kernel is in control whenever it is loading the timer, handling a trap or switching.
  push(
    `init.${mode}` as StringKey,
    mode === 'none' ? ['init'] : ['init', 'load'],
    { os: true },
    {
      n: q,
    },
  );

  if (mode === 'hack') {
    push('hack.try', ['try'], { os: false });
    // the trap only enters the handler; A dies on the next step, when kill(p) runs
    push('hack.fault', ['fault'], { os: true, running: null }, {});
    const alive = [false, true, true];
    const n = next(0, alive)!;
    push(
      'hack.kill',
      // fault_handler() kills A, then dispatches the next process, which reloads the timer
      ['kill', 'kill-switch', 'load'],
      { os: true, running: n, counter: q, alive },
      { to: PROCS[n]! },
    );
  }

  while (s.timeline.length < LIMITS.maxTicks) {
    if (s.running === null) break;
    const cur = s.running;
    if (cur === 0 && doneOthers()) break;
    const remaining = [...s.remaining];
    if (cur !== 0) remaining[cur] = remaining[cur]! - 1;
    const counter = s.counter === null ? null : s.counter - 1;
    push(
      'tick.run',
      // A loops in user_loop(); B and C run their finite work in user_work()
      [cur === 0 ? 'run' : 'work'],
      { os: false, timeline: [...s.timeline, cur], remaining, counter },
      { proc: PROCS[cur]! },
    );

    if (cur !== 0 && remaining[cur]! <= 0) {
      const alive = [...s.alive];
      alive[cur] = false;
      const n = next(cur, alive);
      if (n !== null) {
        push(
          'exit.switch',
          // exit_current() dispatches the next process, which reloads the timer
          s.counter === null ? ['exit', 'exit-switch'] : ['exit', 'load', 'exit-switch'],
          { os: true, alive, running: n, counter: s.counter === null ? null : q },
          { from: PROCS[cur]!, to: PROCS[n]! },
        );
      } else {
        push(
          'exit.last',
          ['exit', 'idle'],
          { alive, running: null, os: true },
          { from: PROCS[cur]! },
        );
      }
    } else if (counter !== null && counter <= 0) {
      const n = next(cur);
      if (n !== null && n !== cur) {
        push(
          'irq.switch',
          ['irq', 'load', 'switch'],
          { os: true, running: n, counter: q },
          { from: PROCS[cur]!, to: PROCS[n]! },
        );
      } else {
        push('irq.same', ['irq', 'irq-same'], { os: true, counter: q }, { proc: PROCS[cur]! });
      }
    }
  }

  if (mode === 'none')
    push('end.none', ['done'], { starved: true }, { b: s.remaining[1]!, c: s.remaining[2]! });
  else if (doneOthers()) push(mode === 'hack' ? 'end.okHack' : 'end.ok', ['done'], {}, {});
  else push('end.limit', ['done'], {}, {});
  return steps;
}

/** Tick at which a process finished, or null if it never did. */
export function finishTime(trace: Trace<State, StringKey>, proc: number): number | null {
  for (const st of trace) {
    if (!st.state.alive[proc] && proc !== 0 && st.state.remaining[proc]! <= 0)
      return st.state.timeline.length;
  }
  return null;
}

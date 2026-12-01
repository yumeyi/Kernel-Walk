/**
 * Mechanism vs policy, made concrete: the mechanism is “a timer interrupts the CPU every q ms and the
 * scheduler switches to the next ready task”. The policy is the value of q. The mechanism never changes.
 */
export const LIMITS = { minQ: 0.1, maxQ: 100, minTasks: 2, maxTasks: 10, switchUs: 5 } as const;

export interface PolicyInput {
  /** Time slice in milliseconds. */
  quantumMs: number;
  /** Runnable CPU-bound tasks. */
  tasks: number;
  /** Cost of one context switch in microseconds. */
  switchUs: number;
}

export interface PolicyResult {
  /** Fraction of CPU time lost to switching. */
  overhead: number;
  /** Longest a ready task can wait for its next turn, in ms. */
  worstWaitMs: number;
}

/**
 * Verdict thresholds. A few percent of pure switching cost is already a lot (and the indirect cache
 * cost of a switch is larger still); a 100 ms gap between turns is where interactive lag becomes visible.
 */
export const OVERHEAD_LIMIT = 0.04;
export const WAIT_LIMIT_MS = 100;
export type Verdict = 'tiny' | 'long' | 'ok';

export function verdict(r: PolicyResult): Verdict {
  return r.overhead > OVERHEAD_LIMIT ? 'tiny' : r.worstWaitMs > WAIT_LIMIT_MS ? 'long' : 'ok';
}

export function normalize(i: PolicyInput): PolicyInput {
  const c = (v: number, lo: number, hi: number, d: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : d));
  return {
    quantumMs: c(i.quantumMs, LIMITS.minQ, LIMITS.maxQ, 10),
    tasks: Math.round(c(i.tasks, LIMITS.minTasks, LIMITS.maxTasks, 4)),
    switchUs: c(i.switchUs, 0, 1000, LIMITS.switchUs),
  };
}

export function evaluate(raw: PolicyInput): PolicyResult {
  const { quantumMs, tasks, switchUs } = normalize(raw);
  const s = switchUs / 1000;
  // A task that just used its slice waits for its own switch-out, then each of the other n − 1 tasks
  // runs one slice and is switched out: (n − 1)·q + n·s.
  return { overhead: s / (quantumMs + s), worstWaitMs: (tasks - 1) * quantumMs + tasks * s };
}

export const PRESETS = [
  { id: 'interactive', quantumMs: 4, tasks: 4 },
  { id: 'balanced', quantumMs: 20, tasks: 4 },
  { id: 'throughput', quantumMs: 100, tasks: 4 },
  { id: 'tiny', quantumMs: 0.1, tasks: 4 },
] as const;

/** All inputs a policy preset sets: its q and n, at the default switch cost. */
export function presetInput(id: string): PolicyInput | undefined {
  const p = PRESETS.find((x) => x.id === id);
  return p && { quantumMs: p.quantumMs, tasks: p.tasks, switchUs: LIMITS.switchUs };
}

/** The preset whose every input equals `i` ('' when the inputs were edited away from all of them). */
export function matchingPreset(i: PolicyInput): string {
  const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  return (
    PRESETS.find((p) => {
      const want = presetInput(p.id)!;
      return (
        same(i.quantumMs, want.quantumMs) &&
        same(i.tasks, want.tasks) &&
        same(i.switchUs, want.switchUs)
      );
    })?.id ?? ''
  );
}

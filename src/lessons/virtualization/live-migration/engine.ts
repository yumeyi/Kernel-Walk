import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export interface Input {
  /** Guest memory in MB. */
  memoryMB: number;
  /** Usable network bandwidth between the hosts, MB/s. */
  bandwidthMBps: number;
  /** Rate at which the guest dirties memory, MB/s (unique pages per second, capped by the memory size). */
  dirtyMBps: number;
  /** Stop pre-copy and pause the guest once the remaining dirty memory is at most this many MB. */
  thresholdMB: number;
  /** Give up and stop-and-copy after this many pre-copy rounds. */
  maxRounds: number;
  /** Auto-converge: percentage by which the guest’s CPU is throttled, which lowers its dirty rate. */
  throttlePct: number;
}

export const LIMITS = {
  memoryMB: [256, 65536],
  bandwidthMBps: [10, 10000],
  dirtyMBps: [0, 10000],
  thresholdMB: [1, 1024],
  maxRounds: [1, 30],
  throttlePct: [0, 90],
} as const;

/** Time to move the CPU and device state and redirect the network to the destination, in ms. */
export const SWITCH_MS = 30;

const DEFAULTS: Input = {
  memoryMB: 4096,
  bandwidthMBps: 1000,
  dirtyMBps: 200,
  thresholdMB: 50,
  maxRounds: 30,
  throttlePct: 0,
};

export function normalize(raw: Input): Input {
  const out = { ...DEFAULTS };
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    const [lo, hi] = LIMITS[k];
    const v = Number(raw[k]);
    out[k] = Number.isFinite(v)
      ? Math.max(lo, Math.min(hi, k === 'maxRounds' ? Math.round(v) : v))
      : DEFAULTS[k];
  }
  // A stop-copy threshold at or above the whole memory would skip pre-copy entirely.
  out.thresholdMB = Math.min(out.thresholdMB, out.memoryMB - 1);
  return out;
}

export interface Round {
  /** MB sent in this round. */
  sent: number;
  seconds: number;
  /** MB the guest dirtied meanwhile (and that the next round must send). */
  dirtied: number;
}
export interface State {
  phase: 'precopy' | 'stop' | 'done';
  rounds: readonly Round[];
  elapsedSeconds: number;
  sentMB: number;
  /** Source VM is paused (downtime). */
  paused: boolean;
  /** Where the guest runs now. */
  runsOn: 'source' | 'nowhere' | 'destination';
  downtimeMs: number | null;
  converged: boolean | null;
}

/**
 * Closed-form helper: the dirty rate after auto-converge throttling. Rounded to 1e-6 MB/s so that
 * floating-point noise (10000 · (1 − 0.9) = 999.9999999999998) cannot make a rate that equals the
 * bandwidth look slightly smaller, which would let pre-copy run to the round limit.
 */
export const effectiveDirty = (i: Input): number =>
  Math.round(i.dirtyMBps * (1 - i.throttlePct / 100) * 1e6) / 1e6;

/** Why pre-copy stopped: dirty set at or under the threshold, no shrinking, or the round limit. */
export type StopReason = 'threshold' | 'stall' | 'limit';

const STOP: Record<StopReason, { key: StringKey; result: StringKey; marks: string[] }> = {
  threshold: { key: 'step.stop', result: 'step.result', marks: ['thr-break', 'stop'] },
  stall: { key: 'step.stall', result: 'step.resultStall', marks: ['stall-break', 'stop'] },
  limit: { key: 'step.limit', result: 'step.resultLimit', marks: ['limit', 'stop'] },
};

/** Pure and deterministic; always terminates after at most `maxRounds` pre-copy rounds. */
export function simulate(raw: Input): Trace<State, StringKey> {
  const i = normalize(raw);
  const d = effectiveDirty(i);
  const steps: Step<State, StringKey>[] = [];
  let s: State = {
    phase: 'precopy',
    rounds: [],
    elapsedSeconds: 0,
    sentMB: 0,
    paused: false,
    runsOn: 'source',
    downtimeMs: null,
    converged: null,
  };
  const push = (
    patch: Partial<State>,
    key: StringKey,
    marks: string[],
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };

  push({}, 'step.init', ['init'], { mem: i.memoryMB, bw: i.bandwidthMBps, dirty: Math.round(d) });

  let toSend = i.memoryMB;
  let reason: StopReason = 'limit';
  let finalDirty = 0;
  for (let n = 1; n <= i.maxRounds; n++) {
    const seconds = toSend / i.bandwidthMBps;
    const dirtied = Math.min(i.memoryMB, d * seconds);
    const round: Round = { sent: toSend, seconds, dirtied };
    push(
      {
        rounds: [...s.rounds, round],
        elapsedSeconds: s.elapsedSeconds + seconds,
        sentMB: s.sentMB + toSend,
      },
      n === 1 ? 'step.round1' : 'step.round',
      ['round'],
      {
        n,
        sent: Math.round(toSend * 10) / 10,
        secs: Math.round(seconds * 1000) / 1000,
        dirty: Math.round(dirtied * 10) / 10,
      },
    );
    finalDirty = dirtied;
    if (dirtied <= i.thresholdMB) {
      reason = 'threshold';
      break;
    }
    // The guest dirties memory at least as fast as it is sent: another round cannot help.
    if (dirtied >= toSend) {
      reason = 'stall';
      break;
    }
    toSend = dirtied; // after the last round the loop ends with reason 'limit'
  }
  const forced = reason !== 'threshold';

  const stopSeconds = finalDirty / i.bandwidthMBps;
  const downtimeMs = stopSeconds * 1000 + SWITCH_MS;
  push({ phase: 'stop', paused: true, runsOn: 'nowhere' }, STOP[reason].key, STOP[reason].marks, {
    dirty: Math.round(finalDirty * 10) / 10,
    thr: i.thresholdMB,
    n: s.rounds.length,
  });
  push(
    {
      elapsedSeconds: s.elapsedSeconds + stopSeconds + SWITCH_MS / 1000,
      sentMB: s.sentMB + finalDirty,
      downtimeMs,
      runsOn: 'destination',
      paused: false,
      phase: 'done',
      converged: !forced,
    },
    'step.switch',
    ['switch'],
    { ms: Math.round(downtimeMs * 10) / 10 },
  );
  // a summary of the whole run: nothing new is executed
  push({}, STOP[reason].result, [], {
    total: Math.round(s.elapsedSeconds * 100) / 100,
    ms: Math.round(downtimeMs * 10) / 10,
    sent: Math.round(s.sentMB),
    mem: i.memoryMB,
    ratio: Math.round((s.sentMB / i.memoryMB) * 10) / 10,
    stopcopy: Math.round((i.memoryMB / i.bandwidthMBps) * 100) / 100,
  });
  return steps;
}

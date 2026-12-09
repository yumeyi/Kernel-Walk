import type { GanttSegment } from '@/components/GanttChart';
import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const MODES = ['common', 'per-core', 'numa', 'hmp'] as const;
export type MpMode = (typeof MODES)[number];

export const AFFINITIES = ['soft', 'hard'] as const;
export type AffinityKind = (typeof AFFINITIES)[number];

export const BALANCES = ['none', 'pull', 'push'] as const;
export type BalanceKind = (typeof BALANCES)[number];

export const LIMITS = {
  minProcs: 2,
  maxProcs: 6,
  burst: [2, 16],
  quantum: [1, 8],
  maxTicks: 120,
} as const;

export interface MpProcSpec {
  id: string;
  burst: number;
  initialCore: 0 | 1;
  homeNode: 0 | 1;
}

export interface MpInput {
  mode: MpMode;
  procs: MpProcSpec[];
  quantum: number;
  affinity: AffinityKind;
  balance: BalanceKind;
  numaAware: boolean;
  hmpAware: boolean;
}

export interface MpProcView {
  id: string;
  index: number;
  burst: number;
  remaining: number;
  initialCore: 0 | 1;
  homeNode: 0 | 1;
  lastCore: number | null;
  runningOn: 0 | 1 | null;
  completion: number | null;
  migrations: number;
}

export interface MpState {
  mode: MpMode;
  time: number;
  coreRunning: [number | null, number | null];
  coreQueues: [number[], number[]];
  sharedQueue: number[];
  coreSegments: [readonly GanttSegment[], readonly GanttSegment[]];
  procs: MpProcView[];
  migrations: number;
  cacheMisses: number;
  numaStalls: number;
  energyUnits: number;
  done: boolean;
  truncated?: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

export function sanitizeInput(raw: MpInput): MpInput {
  const mode: MpMode = MODES.includes(raw.mode) ? raw.mode : 'per-core';
  const procs = raw.procs.slice(0, LIMITS.maxProcs).map((p, i) => ({
    id: p.id || `P${i + 1}`,
    burst: Math.round(clamp(p.burst, LIMITS.burst[0], LIMITS.burst[1])),
    initialCore: p.initialCore === 1 ? (1 as const) : (0 as const),
    homeNode: p.homeNode === 1 ? (1 as const) : (0 as const),
  }));
  while (procs.length < LIMITS.minProcs) {
    procs.push({
      id: `P${procs.length + 1}`,
      burst: 4,
      initialCore: (procs.length % 2) as 0 | 1,
      homeNode: (procs.length % 2) as 0 | 1,
    });
  }
  return {
    mode,
    procs,
    quantum: Math.round(clamp(raw.quantum, LIMITS.quantum[0], LIMITS.quantum[1])),
    affinity: raw.affinity === 'hard' ? 'hard' : 'soft',
    balance: BALANCES.includes(raw.balance) ? raw.balance : 'pull',
    numaAware: Boolean(raw.numaAware),
    hmpAware: Boolean(raw.hmpAware),
  };
}

function pushSeg(
  segs: readonly GanttSegment[],
  kind: GanttSegment['kind'],
  proc: number | null,
  t: number,
): readonly GanttSegment[] {
  const last = segs[segs.length - 1];
  if (last && last.kind === kind && last.proc === proc && last.end === t) {
    return [...segs.slice(0, -1), { ...last, end: t + 1 }];
  }
  return [...segs, { kind, proc, start: t, end: t + 1 }];
}

export function simulate(rawInput: MpInput): Trace<MpState, StringKey> {
  const input = sanitizeInput(rawInput);
  const { mode, procs, quantum, affinity, balance, numaAware, hmpAware } = input;
  const n = procs.length;

  const rem = procs.map((p) => p.burst);
  const lastCore = procs.map<number | null>(() => null);
  const completion = procs.map<number | null>(() => null);
  const procMigrations = procs.map(() => 0);
  const remoteTicks = procs.map(() => 0);

  const sharedQ: number[] = [];
  const coreQs: [number[], number[]] = [[], []];

  if (mode === 'common') {
    for (let i = 0; i < n; i++) sharedQ.push(i);
  } else if (mode === 'per-core') {
    for (let i = 0; i < n; i++) coreQs[procs[i]!.initialCore].push(i);
  } else if (mode === 'numa') {
    for (let i = 0; i < n; i++) {
      const target = numaAware ? procs[i]!.homeNode : procs[i]!.initialCore;
      coreQs[target].push(i);
    }
  } else {
    // HMP: heavy (>= 6) to Big (core 0), light (< 6) to LITTLE (core 1) when aware.
    for (let i = 0; i < n; i++) {
      const target = hmpAware ? (procs[i]!.burst >= 6 ? 0 : 1) : procs[i]!.initialCore;
      coreQs[target].push(i);
    }
  }

  // HMP-aware routing runs once, when the tasks are placed (t = 0).
  const hmpRouteMarks =
    mode === 'hmp' && hmpAware
      ? [...new Set(procs.map((p) => (p.burst >= 6 ? 'hmp-big' : 'hmp-little')))]
      : [];

  const running: [number | null, number | null] = [null, null];
  const qUsed: [number, number] = [0, 0];
  let coreSegs: [readonly GanttSegment[], readonly GanttSegment[]] = [[], []];

  let migrations = 0;
  const doneKey = (): StringKey => (migrations === 1 ? 'step.doneOne' : 'step.done');
  let cacheMisses = 0;
  let numaStalls = 0;
  let energyUnits = 0;
  const steps: Step<MpState, StringKey>[] = [];

  const allDone = () => rem.every((r) => r <= 0);

  const snapshot = (
    time: number,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
    done: boolean,
  ) => {
    steps.push({
      state: {
        mode,
        time,
        coreRunning: [running[0], running[1]],
        coreQueues: [[...coreQs[0]], [...coreQs[1]]],
        sharedQueue: [...sharedQ],
        coreSegments: [coreSegs[0], coreSegs[1]],
        procs: procs.map((p, i) => ({
          id: p.id,
          index: i,
          burst: p.burst,
          remaining: rem[i]!,
          initialCore: p.initialCore,
          homeNode: p.homeNode,
          lastCore: lastCore[i]!,
          runningOn: running[0] === i ? 0 : running[1] === i ? 1 : null,
          completion: completion[i]!,
          migrations: procMigrations[i]!,
        })),
        migrations,
        cacheMisses,
        numaStalls,
        energyUnits,
        done,
      },
      narration: { key, params },
      marks: [...new Set(marks)],
    });
  };

  const doneMark =
    mode === 'common'
      ? 'common-done'
      : mode === 'per-core'
        ? 'percore-done'
        : mode === 'numa'
          ? 'numa-done'
          : 'hmp-done';

  for (let t = 0; t < LIMITS.maxTicks; t++) {
    const marks: string[] = t === 0 ? [...hmpRouteMarks] : [];
    let movedDesc = '';
    let movedFrom = 0;
    let movedTo = 0;
    /** Where the moved process last ran, read before it is dispatched on its new core. */
    let movedLast: number | null = null;
    let hmpStolen = '';

    // 1. Complete finished tasks from previous tick.
    for (const c of [0, 1] as const) {
      const p = running[c];
      if (p !== null && rem[p]! <= 0) {
        completion[p] = t;
        running[c] = null;
        qUsed[c] = 0;
      }
    }

    if (allDone()) {
      snapshot(t, doneKey(), { t, mig: migrations }, [doneMark], true);
      return steps;
    }

    // 2. Quantum expiry.
    for (const c of [0, 1] as const) {
      const p = running[c];
      if (p !== null && qUsed[c] >= quantum) {
        qUsed[c] = 0;
        if (mode === 'common') {
          if (sharedQ.length > 0) {
            sharedQ.push(p);
            running[c] = null;
          }
        } else if (coreQs[c].length > 0) {
          coreQs[c].push(p);
          running[c] = null;
        }
      }
    }

    // 3. Load balancing (per-core soft affinity, or HMP idle-Big work stealing).
    // An idle core with an empty queue could take work from the other core only if that core has
    // a waiting process it will not start itself this tick: an idle core keeps the head of its own
    // queue (otherwise both idle cores would swap one task back and forth). One rule for pull, and
    // for when hard affinity is what keeps the core idle (M-U07-04).
    const stealable = (idleCore: 0 | 1) => {
      const busyCore = (1 - idleCore) as 0 | 1;
      return (
        running[idleCore] === null &&
        coreQs[idleCore].length === 0 &&
        coreQs[busyCore].length > (running[busyCore] === null ? 1 : 0)
      );
    };
    if (mode === 'per-core') {
      if (affinity === 'soft') {
        if (balance === 'pull') {
          for (const idleCore of [0, 1] as const) {
            const busyCore = (1 - idleCore) as 0 | 1;
            if (stealable(idleCore)) {
              const stolen = coreQs[busyCore].pop()!;
              coreQs[idleCore].push(stolen);
              movedDesc = procs[stolen]!.id;
              movedFrom = busyCore;
              movedTo = idleCore;
              movedLast = lastCore[stolen]!;
              marks.push('percore-pull');
            }
          }
        } else if (balance === 'push' && t > 0 && t % 4 === 0) {
          const load0 = (running[0] !== null ? 1 : 0) + coreQs[0].length;
          const load1 = (running[1] !== null ? 1 : 0) + coreQs[1].length;
          const heavy = load0 > load1 ? 0 : load1 > load0 ? 1 : null;
          if (heavy !== null) {
            const light = (1 - heavy) as 0 | 1;
            const diff = Math.abs(load0 - load1);
            if (diff >= 2 && coreQs[heavy].length > 0) {
              const pushed = coreQs[heavy].pop()!;
              coreQs[light].push(pushed);
              movedDesc = procs[pushed]!.id;
              movedFrom = heavy;
              movedTo = light;
              movedLast = lastCore[pushed]!;
              marks.push('percore-push');
            }
          }
        }
      } else if (stealable(0) || stealable(1)) {
        marks.push('percore-hard');
      }
    } else if (mode === 'hmp' && hmpAware) {
      // If Big core (0) is completely idle while LITTLE has waiting work, pull it to Big.
      if (running[0] === null && coreQs[0].length === 0 && coreQs[1].length > 0) {
        const stolen = coreQs[1].pop()!;
        coreQs[0].push(stolen);
        hmpStolen = procs[stolen]!.id;
        marks.push('hmp-steal');
      }
    }

    // 4. Dispatch onto empty cores.
    for (const c of [0, 1] as const) {
      if (running[c] !== null) continue;
      const next = mode === 'common' ? sharedQ.shift() : coreQs[c].shift();
      if (next !== undefined) {
        running[c] = next;
        qUsed[c] = 0;
        if (lastCore[next] === null) {
          cacheMisses += 1;
        } else if (lastCore[next] !== c) {
          migrations += 1;
          procMigrations[next]! += 1;
          cacheMisses += 1;
          if (mode === 'common') marks.push('common-migrate');
        }
        lastCore[next] = c;
        if (mode === 'common') marks.push('common-pop');
        else if (mode === 'per-core') marks.push('percore-local');
      }
    }

    // 5. Execute 1 tick on both cores.
    const idle0 = running[0] === null;
    const idle1 = running[1] === null;
    let tickKey: StringKey =
      idle0 && idle1
        ? 'step.tickIdleBoth'
        : idle0
          ? 'step.tickIdle0'
          : idle1
            ? 'step.tickIdle1'
            : 'step.tick';
    const params: Record<string, string | number> = {
      t,
      c0: running[0] !== null ? procs[running[0]!]!.id : '—',
      c1: running[1] !== null ? procs[running[1]!]!.id : '—',
    };
    const stalled: { proc: string; node: 0 | 1; core: 0 | 1 }[] = [];

    for (const c of [0, 1] as const) {
      const p = running[c];
      if (p === null) {
        coreSegs =
          c === 0
            ? [pushSeg(coreSegs[0], 'idle', null, t), coreSegs[1]]
            : [coreSegs[0], pushSeg(coreSegs[1], 'idle', null, t)];
        continue;
      }

      coreSegs =
        c === 0
          ? [pushSeg(coreSegs[0], 'run', p, t), coreSegs[1]]
          : [coreSegs[0], pushSeg(coreSegs[1], 'run', p, t)];
      qUsed[c] += 1;

      if (mode === 'numa') {
        const isRemote = procs[p]!.homeNode !== c;
        if (isRemote) {
          marks.push('numa-remote');
          remoteTicks[p]! += 1;
          if (remoteTicks[p]! % 3 === 2) {
            numaStalls += 1;
            stalled.push({ proc: procs[p]!.id, node: procs[p]!.homeNode, core: c });
          } else {
            rem[p]! = Math.max(0, rem[p]! - 1);
          }
        } else {
          marks.push('numa-local');
          rem[p]! = Math.max(0, rem[p]! - 1);
        }
      } else if (mode === 'hmp') {
        const speed = c === 0 ? 2 : 1;
        const watts = c === 0 ? 3 : 1;
        energyUnits += watts;
        rem[p]! = Math.max(0, rem[p]! - speed);
        marks.push('hmp-run');
      } else {
        rem[p]! = Math.max(0, rem[p]! - 1);
      }
    }

    if (stalled.length === 1) {
      tickKey = 'step.numaStall';
      params.proc = stalled[0]!.proc;
      params.node = stalled[0]!.node;
      params.core = stalled[0]!.core;
    } else if (stalled.length === 2) {
      tickKey = 'step.numaStallBoth';
      params.p0 = stalled[0]!.proc;
      params.n0 = stalled[0]!.node;
      params.c0 = stalled[0]!.core;
      params.p1 = stalled[1]!.proc;
      params.n1 = stalled[1]!.node;
      params.c1 = stalled[1]!.core;
    }

    if (movedDesc) {
      // Both balancers take the tail of the queue: often the process whose quantum just expired
      // there, so say whether it leaves a warm cache behind (S-cpu-scheduling-04).
      const base = balance === 'pull' ? 'step.pull' : 'step.push';
      tickKey =
        movedLast === null
          ? base
          : movedLast === movedFrom
            ? (`${base}Hot` as const)
            : (`${base}Back` as const);
      params.proc = movedDesc;
      params.from = movedFrom;
      params.to = movedTo;
    } else if (marks.includes('percore-hard')) {
      tickKey = 'step.hardBlocked';
    } else if (hmpStolen) {
      tickKey = 'step.hmpSteal';
      params.proc = hmpStolen;
    }

    // No fallback mark: a tick without a dispatch highlights no dispatch line.

    snapshot(t, tickKey, params, marks, false);
  }

  for (const c of [0, 1] as const) {
    const p = running[c];
    if (p !== null && rem[p]! <= 0) {
      completion[p] = LIMITS.maxTicks;
      running[c] = null;
      qUsed[c] = 0;
    }
  }
  if (allDone()) {
    snapshot(LIMITS.maxTicks, doneKey(), { t: LIMITS.maxTicks, mig: migrations }, [doneMark], true);
    return steps;
  }

  const last = steps[steps.length - 1];
  if (last) last.state.truncated = true;
  return steps;
}

export interface MpMetrics {
  makespan: number;
  avgTurnaround: number;
  migrations: number;
  cacheMisses: number;
  numaStalls: number;
  energyUnits: number;
  util0: number;
  util1: number;
}

export function metrics(trace: Trace<MpState, StringKey>): MpMetrics {
  const final = trace[trace.length - 1]!.state;
  // On a truncated run the last segments end one tick after final.time.
  const lastEnd = Math.max(0, ...final.coreSegments.flat().map((g) => g.end));
  const makespan = Math.max(final.time, lastEnd);
  const busy = (segs: readonly GanttSegment[]) =>
    segs.filter((s) => s.kind === 'run').reduce((s, g) => s + g.end - g.start, 0);
  const avgTurnaround =
    final.procs.reduce((s, p) => s + (p.completion ?? makespan), 0) /
    Math.max(final.procs.length, 1);

  return {
    makespan,
    avgTurnaround,
    migrations: final.migrations,
    cacheMisses: final.cacheMisses,
    numaStalls: final.numaStalls,
    energyUnits: final.energyUnits,
    util0: makespan > 0 ? busy(final.coreSegments[0]) / makespan : 0,
    util1: makespan > 0 ? busy(final.coreSegments[1]) / makespan : 0,
  };
}

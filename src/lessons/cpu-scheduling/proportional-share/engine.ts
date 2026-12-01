import type { GanttSegment } from '@/components/GanttChart';
import { createRng } from '@/engine/rng';
import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const MODES = ['lottery', 'stride', 'fair-share'] as const;
export type ShareMode = (typeof MODES)[number];

export const GROUPS = ['A', 'B'] as const;
export type GroupId = (typeof GROUPS)[number];

export const STRIDE_NUMERATOR = 10000;

export const LIMITS = {
  minProcs: 2,
  maxProcs: 6,
  tickets: [1, 500],
  ticks: [6, 60],
  seed: [1, 9999],
  groupWeight: [10, 200],
} as const;

export interface ShareProcSpec {
  id: string;
  tickets: number;
  group: GroupId;
}

export interface ShareInput {
  mode: ShareMode;
  procs: ShareProcSpec[];
  ticks: number;
  seed: number;
  groupWeights: Record<GroupId, number>;
}

export interface ShareProcState {
  id: string;
  index: number;
  tickets: number;
  group: GroupId;
  ticketLo: number;
  ticketHi: number;
  stride: number;
  passBefore: number;
  pass: number;
  count: number;
  targetShare: number;
  actualShare: number;
}

export interface GroupState {
  id: GroupId;
  active: boolean;
  weight: number;
  stride: number;
  passBefore: number;
  pass: number;
  count: number;
  targetShare: number;
  actualShare: number;
}

export interface ShareState {
  mode: ShareMode;
  /** Time tick currently shown ([time, time + 1) when !done; total ticks when done). */
  time: number;
  ticksCompleted: number;
  totalTicks: number;
  totalTickets: number;
  winner: number | null;
  winnerGroup: GroupId | null;
  winningTicket: number | null;
  procs: ShareProcState[];
  groups: GroupState[];
  segments: readonly GanttSegment[];
  done: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

export function sanitizeInput(raw: ShareInput): ShareInput {
  const mode: ShareMode = MODES.includes(raw.mode) ? raw.mode : 'stride';
  const procs = raw.procs.slice(0, LIMITS.maxProcs).map((p, i) => ({
    id: p.id || `P${i + 1}`,
    tickets: Math.round(clamp(p.tickets, LIMITS.tickets[0], LIMITS.tickets[1])),
    group: p.group === 'B' ? ('B' as const) : ('A' as const),
  }));
  while (procs.length < LIMITS.minProcs) {
    procs.push({
      id: `P${procs.length + 1}`,
      tickets: 50,
      group: procs.length % 2 === 0 ? 'A' : 'B',
    });
  }
  return {
    mode,
    procs,
    ticks: Math.round(clamp(raw.ticks, LIMITS.ticks[0], LIMITS.ticks[1])),
    seed: Math.round(clamp(raw.seed, LIMITS.seed[0], LIMITS.seed[1])),
    groupWeights: {
      A: Math.round(clamp(raw.groupWeights?.A ?? 50, LIMITS.groupWeight[0], LIMITS.groupWeight[1])),
      B: Math.round(clamp(raw.groupWeights?.B ?? 50, LIMITS.groupWeight[0], LIMITS.groupWeight[1])),
    },
  };
}

function pushSegment(
  segments: readonly GanttSegment[],
  proc: number,
  t: number,
): readonly GanttSegment[] {
  const last = segments[segments.length - 1];
  if (last && last.kind === 'run' && last.proc === proc && last.end === t) {
    return [...segments.slice(0, -1), { ...last, end: t + 1 }];
  }
  return [...segments, { kind: 'run', proc, start: t, end: t + 1 }];
}

/** Strides such as 10000 / 3 are fractions: show one decimal so that 3333.3 + 3333.3 = 6666.7 adds up. */
export function passNum(v: number): string {
  return Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : v.toFixed(1);
}

export function simulate(rawInput: ShareInput): Trace<ShareState, StringKey> {
  const input = sanitizeInput(rawInput);
  const { mode, procs, ticks, seed, groupWeights } = input;
  const rng = createRng(seed);

  const totalTickets = procs.reduce((s, p) => s + p.tickets, 0);
  let cursor = 0;
  const ranges = procs.map((p) => {
    const lo = cursor;
    const hi = cursor + p.tickets - 1;
    cursor += p.tickets;
    return { lo, hi };
  });

  const groupTicketSum: Record<GroupId, number> = { A: 0, B: 0 };
  const groupActive: Record<GroupId, boolean> = { A: false, B: false };
  for (const p of procs) {
    groupTicketSum[p.group] += p.tickets;
    groupActive[p.group] = true;
  }
  const activeGroupWeightSum =
    (groupActive.A ? groupWeights.A : 0) + (groupActive.B ? groupWeights.B : 0);

  const targetShareOf = (i: number): number => {
    const p = procs[i]!;
    if (mode === 'fair-share') {
      const gw = activeGroupWeightSum > 0 ? groupWeights[p.group] / activeGroupWeightSum : 0;
      const gts = groupTicketSum[p.group];
      return gts > 0 ? gw * (p.tickets / gts) : 0;
    }
    return totalTickets > 0 ? p.tickets / totalTickets : 0;
  };

  const strides = procs.map((p) => STRIDE_NUMERATOR / p.tickets);
  const passes = procs.map(() => 0);
  const passBefore = procs.map(() => 0);
  const counts = procs.map(() => 0);

  const groupStrides: Record<GroupId, number> = {
    A: STRIDE_NUMERATOR / groupWeights.A,
    B: STRIDE_NUMERATOR / groupWeights.B,
  };
  const groupPasses: Record<GroupId, number> = { A: 0, B: 0 };
  const groupPassBefore: Record<GroupId, number> = { A: 0, B: 0 };
  const groupCounts: Record<GroupId, number> = { A: 0, B: 0 };

  let segments: readonly GanttSegment[] = [];
  const steps: Step<ShareState, StringKey>[] = [];

  const buildSnapshot = (
    time: number,
    ticksCompleted: number,
    winner: number | null,
    winnerGroup: GroupId | null,
    winningTicket: number | null,
    done: boolean,
  ): ShareState => ({
    mode,
    time,
    ticksCompleted,
    totalTicks: ticks,
    totalTickets,
    winner,
    winnerGroup,
    winningTicket,
    procs: procs.map((p, i) => ({
      id: p.id,
      index: i,
      tickets: p.tickets,
      group: p.group,
      ticketLo: ranges[i]!.lo,
      ticketHi: ranges[i]!.hi,
      stride: strides[i]!,
      passBefore: passBefore[i]!,
      pass: passes[i]!,
      count: counts[i]!,
      targetShare: targetShareOf(i),
      actualShare: ticksCompleted > 0 ? counts[i]! / ticksCompleted : 0,
    })),
    groups: GROUPS.map((g) => ({
      id: g,
      active: groupActive[g],
      weight: groupWeights[g],
      stride: groupStrides[g],
      passBefore: groupPassBefore[g],
      pass: groupPasses[g],
      count: groupCounts[g],
      targetShare:
        groupActive[g] && activeGroupWeightSum > 0 ? groupWeights[g] / activeGroupWeightSum : 0,
      actualShare: ticksCompleted > 0 ? groupCounts[g] / ticksCompleted : 0,
    })),
    segments,
    done,
  });

  for (let t = 0; t < ticks; t++) {
    for (let i = 0; i < procs.length; i++) passBefore[i] = passes[i]!;
    groupPassBefore.A = groupPasses.A;
    groupPassBefore.B = groupPasses.B;

    let winner = 0;
    let winningTicket: number | null = null;
    let winnerGroup: GroupId | null = null;

    if (mode === 'lottery') {
      winningTicket = rng.int(0, totalTickets - 1);
      let acc = 0;
      for (let i = 0; i < procs.length; i++) {
        acc += procs[i]!.tickets;
        if (acc > winningTicket) {
          winner = i;
          break;
        }
      }
      counts[winner]! += 1;
      winnerGroup = procs[winner]!.group;
      groupCounts[winnerGroup] += 1;
      segments = pushSegment(segments, winner, t);
      steps.push({
        state: buildSnapshot(t, t + 1, winner, winnerGroup, winningTicket, false),
        narration: {
          key: 'step.lottery',
          params: {
            t,
            ticket: winningTicket,
            proc: procs[winner]!.id,
            lo: ranges[winner]!.lo,
            hi: ranges[winner]!.hi,
          },
        },
        marks: ['lottery-draw', 'lottery-walk', 'lottery-win'],
      });
    } else if (mode === 'stride') {
      let best = 0;
      for (let i = 1; i < procs.length; i++) {
        if (passes[i]! < passes[best]! - 1e-9) best = i;
      }
      winner = best;
      const before = passes[winner]!;
      passes[winner] = before + strides[winner]!;
      counts[winner]! += 1;
      winnerGroup = procs[winner]!.group;
      groupCounts[winnerGroup] += 1;
      segments = pushSegment(segments, winner, t);
      steps.push({
        state: buildSnapshot(t, t + 1, winner, winnerGroup, null, false),
        narration: {
          key: 'step.stride',
          params: {
            t,
            proc: procs[winner]!.id,
            before: passNum(before),
            stride: passNum(strides[winner]!),
            after: passNum(passes[winner]!),
          },
        },
        marks: ['stride-pick', 'stride-advance'],
      });
    } else {
      const activeGroups = GROUPS.filter((g) => groupActive[g]);
      let chosenGroup = activeGroups[0]!;
      for (const g of activeGroups.slice(1)) {
        if (groupPasses[g] < groupPasses[chosenGroup] - 1e-9) chosenGroup = g;
      }
      const members = procs.map((p, i) => ({ p, i })).filter((x) => x.p.group === chosenGroup);
      let best = members[0]!.i;
      for (const m of members.slice(1)) {
        if (passes[m.i]! < passes[best]! - 1e-9) best = m.i;
      }
      winner = best;
      winnerGroup = chosenGroup;
      groupPasses[chosenGroup] += groupStrides[chosenGroup];
      passes[winner]! += strides[winner]!;
      counts[winner]! += 1;
      groupCounts[chosenGroup] += 1;
      segments = pushSegment(segments, winner, t);
      steps.push({
        state: buildSnapshot(t, t + 1, winner, chosenGroup, null, false),
        narration: {
          key: 'step.fair',
          params: {
            t,
            group: chosenGroup,
            proc: procs[winner]!.id,
            gPass: passNum(groupPasses[chosenGroup]),
            pPass: passNum(passes[winner]!),
          },
        },
        marks: ['fair-group', 'fair-proc', 'fair-advance'],
      });
    }
  }

  for (let i = 0; i < procs.length; i++) passBefore[i] = passes[i]!;
  groupPassBefore.A = groupPasses.A;
  groupPassBefore.B = groupPasses.B;

  const doneMark =
    mode === 'lottery' ? 'lottery-done' : mode === 'stride' ? 'stride-done' : 'fair-done';
  steps.push({
    state: buildSnapshot(ticks, ticks, null, null, null, true),
    narration: { key: 'step.done', params: { ticks } },
    marks: [doneMark],
  });

  return steps;
}

export interface ShareMetricsRow {
  id: string;
  group: GroupId;
  tickets: number;
  actualTicks: number;
  actualShare: number;
  targetShare: number;
  errorPct: number;
}

export interface ShareMetrics {
  rows: ShareMetricsRow[];
  maxAbsErrorPct: number;
  totalTicks: number;
}

export function metrics(trace: Trace<ShareState, StringKey>): ShareMetrics {
  const final = trace[trace.length - 1]!.state;
  const rows: ShareMetricsRow[] = final.procs.map((p) => {
    const errorPct = (p.actualShare - p.targetShare) * 100;
    return {
      id: p.id,
      group: p.group,
      tickets: p.tickets,
      actualTicks: p.count,
      actualShare: p.actualShare,
      targetShare: p.targetShare,
      errorPct,
    };
  });
  const maxAbsErrorPct = rows.reduce((m, r) => Math.max(m, Math.abs(r.errorPct)), 0);
  return { rows, maxAbsErrorPct, totalTicks: final.ticksCompleted };
}

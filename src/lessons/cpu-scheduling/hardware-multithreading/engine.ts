import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const MODES = ['single', 'coarse', 'fine', 'smt'] as const;
export type HmtMode = (typeof MODES)[number];

export type OpKind = 'C' | 'M';

export const LIMITS = {
  minOps: 4,
  maxOps: 10,
  stallLen: [2, 6],
  switchCost: [1, 3],
  maxCycles: 120,
} as const;

export interface HmtInput {
  mode: HmtMode;
  ops0: OpKind[];
  ops1: OpKind[];
  stallLen: number;
  switchCost: number;
}

export type SlotEvent =
  | { kind: 'issue'; thread: 0 | 1; op: OpKind; opIndex: number }
  | { kind: 'stall'; thread?: 0 | 1 }
  | { kind: 'flush' }
  | { kind: 'empty' };

export interface CycleRow {
  cycle: number;
  slots: [SlotEvent, SlotEvent];
  stallBars: [boolean, boolean];
}

export interface HmtState {
  mode: HmtMode;
  cycle: number;
  activeThread: 0 | 1;
  pc: [number, number];
  stallLeft: [number, number];
  /** Stall cycles left at the start of this cycle, this one included (what the cards show). */
  stallNow: [number, number];
  cycles: readonly CycleRow[];
  opsIssued: number;
  stallCycles: number;
  flushCycles: number;
  dualIssueCycles: number;
  done: boolean;
  truncated?: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

function sanitizeOps(raw: readonly OpKind[]): OpKind[] {
  const out = raw.slice(0, LIMITS.maxOps).map((o) => (o === 'M' ? ('M' as const) : ('C' as const)));
  while (out.length < LIMITS.minOps) out.push('C');
  return out;
}

export function sanitizeInput(raw: HmtInput): HmtInput {
  return {
    mode: MODES.includes(raw.mode) ? raw.mode : 'coarse',
    ops0: sanitizeOps(raw.ops0),
    ops1: sanitizeOps(raw.ops1),
    stallLen: Math.round(clamp(raw.stallLen, LIMITS.stallLen[0], LIMITS.stallLen[1])),
    switchCost: Math.round(clamp(raw.switchCost, LIMITS.switchCost[0], LIMITS.switchCost[1])),
  };
}

export function simulate(rawInput: HmtInput): Trace<HmtState, StringKey> {
  const input = sanitizeInput(rawInput);
  const { mode, ops0, ops1, stallLen, switchCost } = input;
  const ops: [OpKind[], OpKind[]] = [ops0, ops1];

  const pc: [number, number] = [0, 0];
  const stallLeft: [number, number] = [0, 0];
  let active: 0 | 1 = 0;
  let flushLeft = 0;
  let fineTurn: 0 | 1 = 0;

  let opsIssued = 0;
  let stallCycles = 0;
  let flushCycles = 0;
  let dualIssueCycles = 0;
  let rows: readonly CycleRow[] = [];
  const steps: Step<HmtState, StringKey>[] = [];

  const isDone = (h: 0 | 1) => pc[h] >= ops[h].length && stallLeft[h] === 0;
  const canIssue = (h: 0 | 1) => pc[h] < ops[h].length && stallLeft[h] === 0;
  const allDone = () => isDone(0) && isDone(1);

  const snapshot = (
    cycle: number,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
    done: boolean,
    stallNow: [number, number] = [0, 0],
  ) => {
    steps.push({
      state: {
        mode,
        cycle,
        activeThread: active,
        pc: [pc[0], pc[1]],
        stallLeft: [stallLeft[0], stallLeft[1]],
        stallNow,
        cycles: rows,
        opsIssued,
        stallCycles,
        flushCycles,
        dualIssueCycles,
        done,
      },
      narration: { key, params },
      marks: [...new Set(marks)],
    });
  };

  const doneMark =
    mode === 'single'
      ? 'single-done'
      : mode === 'coarse'
        ? 'coarse-done'
        : mode === 'fine'
          ? 'fine-done'
          : 'smt-done';
  const finish = (c: number) =>
    snapshot(
      c,
      'step.done',
      { cycles: c, ipc: c > 0 ? (opsIssued / c).toFixed(2) : '0' },
      [doneMark],
      true,
    );

  for (let c = 0; c < LIMITS.maxCycles; c++) {
    if (allDone()) {
      finish(c);
      return steps;
    }

    const stallNow: [number, number] = [stallLeft[0], stallLeft[1]];
    const stalledAtStart: [boolean, boolean] = [stallLeft[0] > 0, stallLeft[1] > 0];
    const newlyStalled: [boolean, boolean] = [false, false];
    let slots: [SlotEvent, SlotEvent] = [{ kind: 'empty' }, { kind: 'empty' }];
    let key: StringKey = 'step.issue1';
    const params: Record<string, string | number> = { c };
    const marks: string[] = [];

    if (mode === 'single') {
      if (isDone(active)) active = (1 - active) as 0 | 1;
      if (canIssue(active)) {
        const idx = pc[active];
        const op = ops[active][idx]!;
        pc[active] += 1;
        opsIssued += 1;
        if (op === 'M') newlyStalled[active] = true;
        slots = [{ kind: 'issue', thread: active, op, opIndex: idx }, { kind: 'empty' }];
        key = op === 'M' ? 'step.memIssue' : 'step.issue1';
        params.h = `H${active}`;
        params.op = op;
        marks.push('single-issue');
      } else {
        stallCycles += 1;
        slots = [{ kind: 'stall', thread: active }, { kind: 'empty' }];
        key = 'step.stall';
        params.h = `H${active}`;
        marks.push('single-stall');
      }
    } else if (mode === 'coarse') {
      if (flushLeft > 0) {
        flushLeft -= 1;
        flushCycles += 1;
        slots = [{ kind: 'flush' }, { kind: 'flush' }];
        key = 'step.flush';
        params.h = `H${active}`;
        marks.push('coarse-flush-cont');
      } else if (canIssue(active)) {
        const idx = pc[active];
        const op = ops[active][idx]!;
        pc[active] += 1;
        opsIssued += 1;
        if (op === 'M') newlyStalled[active] = true;
        slots = [{ kind: 'issue', thread: active, op, opIndex: idx }, { kind: 'empty' }];
        key = op === 'M' ? 'step.memIssue' : 'step.issue1';
        params.h = `H${active}`;
        params.op = op;
        marks.push('coarse-issue');
      } else {
        const other = (1 - active) as 0 | 1;
        if (canIssue(other)) {
          active = other;
          flushLeft = switchCost - 1;
          flushCycles += 1;
          slots = [{ kind: 'flush' }, { kind: 'flush' }];
          key = 'step.flush';
          params.h = `H${active}`;
          marks.push('coarse-flush-start');
        } else if (!isDone(active) && !isDone(other)) {
          // Both wait on memory: there is no thread to switch to (M-U07-01).
          stallCycles += 1;
          slots = [{ kind: 'stall' }, { kind: 'empty' }];
          key = 'step.bothStall';
          marks.push('coarse-stall');
        } else {
          // If the active thread has already finished, the cycle is lost waiting on the other one.
          const waiter = isDone(active) ? other : active;
          stallCycles += 1;
          slots = [{ kind: 'stall', thread: waiter }, { kind: 'empty' }];
          key = 'step.stall';
          params.h = `H${waiter}`;
          marks.push('coarse-stall');
        }
      }
    } else if (mode === 'fine') {
      const first = fineTurn;
      const second = (1 - first) as 0 | 1;
      const chosen = canIssue(first) ? first : canIssue(second) ? second : null;
      if (chosen !== null) {
        active = chosen;
        fineTurn = (1 - chosen) as 0 | 1;
        const idx = pc[chosen];
        const op = ops[chosen][idx]!;
        pc[chosen] += 1;
        opsIssued += 1;
        if (op === 'M') newlyStalled[chosen] = true;
        slots = [{ kind: 'issue', thread: chosen, op, opIndex: idx }, { kind: 'empty' }];
        key = op === 'M' ? 'step.memIssue' : 'step.issue1';
        params.h = `H${chosen}`;
        params.op = op;
        marks.push('fine-issue');
      } else {
        const waiting = ([0, 1] as const).filter((h) => !isDone(h));
        stallCycles += 1;
        if (waiting.length === 1) {
          slots = [{ kind: 'stall', thread: waiting[0] }, { kind: 'empty' }];
          key = 'step.stall';
          params.h = `H${waiting[0]}`;
        } else {
          slots = [{ kind: 'stall' }, { kind: 'empty' }];
          key = 'step.bothStall';
        }
        marks.push('fine-stall');
      }
    } else {
      const r0 = canIssue(0);
      const r1 = canIssue(1);
      if (r0 && r1) {
        const i0 = pc[0];
        const i1 = pc[1];
        const o0 = ops[0][i0]!;
        const o1 = ops[1][i1]!;
        pc[0] += 1;
        pc[1] += 1;
        opsIssued += 2;
        dualIssueCycles += 1;
        if (o0 === 'M') newlyStalled[0] = true;
        if (o1 === 'M') newlyStalled[1] = true;
        slots = [
          { kind: 'issue', thread: 0, op: o0, opIndex: i0 },
          { kind: 'issue', thread: 1, op: o1, opIndex: i1 },
        ];
        key = 'step.smtDual';
        params.op0 = o0;
        params.op1 = o1;
        marks.push('smt-dual');
      } else if (r0 || r1) {
        const h: 0 | 1 = r0 ? 0 : 1;
        const other: 0 | 1 = r0 ? 1 : 0;
        const idx = pc[h];
        const op = ops[h][idx]!;
        pc[h] += 1;
        opsIssued += 1;
        if (op === 'M') newlyStalled[h] = true;
        slots = [
          { kind: 'issue', thread: h, op, opIndex: idx },
          stallLeft[other] > 0 ? { kind: 'stall', thread: other } : { kind: 'empty' },
        ];
        key = op === 'M' ? 'step.memIssue' : 'step.issue1';
        params.h = `H${h}`;
        params.op = op;
        marks.push('smt-single');
      } else {
        const s0 = !isDone(0);
        const s1 = !isDone(1);
        stallCycles += 1;
        slots = [
          s0 ? { kind: 'stall', thread: 0 } : { kind: 'empty' },
          s1 ? { kind: 'stall', thread: 1 } : { kind: 'empty' },
        ];
        if (s0 && s1) {
          key = 'step.bothStall';
        } else {
          key = 'step.stall';
          params.h = s0 ? 'H0' : 'H1';
        }
        marks.push('smt-stall');
      }
    }

    // Advance existing memory stalls and start any stalls triggered on this cycle.
    for (const h of [0, 1] as const) {
      if (stalledAtStart[h]) stallLeft[h] = Math.max(0, stallLeft[h] - 1);
      if (newlyStalled[h]) stallLeft[h] = stallLen;
    }

    rows = [...rows, { cycle: c, slots, stallBars: stalledAtStart }];
    snapshot(c, key, params, marks, false, stallNow);
  }

  // Finishing on exactly the last allowed cycle is a normal end, not a truncation.
  if (allDone()) {
    finish(LIMITS.maxCycles);
    return steps;
  }
  const last = steps[steps.length - 1];
  if (last) last.state.truncated = true;
  return steps;
}

export interface HmtMetrics {
  cycles: number;
  opsIssued: number;
  ipc: number;
  stallCycles: number;
  flushCycles: number;
  dualIssueCycles: number;
  /** The run hit LIMITS.maxCycles first: the counts are lower bounds and IPC is partial. */
  truncated: boolean;
}

export function metrics(trace: Trace<HmtState, StringKey>): HmtMetrics {
  const final = trace[trace.length - 1]!.state;
  // A truncated run stops right after its last cycle row, before the step counter moves on.
  const cycles = Math.max(final.cycle, final.cycles.length);
  return {
    cycles,
    opsIssued: final.opsIssued,
    ipc: cycles > 0 ? final.opsIssued / cycles : 0,
    stallCycles: final.stallCycles,
    flushCycles: final.flushCycles,
    dualIssueCycles: final.dualIssueCycles,
    truncated: final.truncated === true,
  };
}

export function compareModes(input: HmtInput): { mode: HmtMode; metrics: HmtMetrics }[] {
  return MODES.map((mode) => ({
    mode,
    metrics: metrics(simulate({ ...input, mode })),
  }));
}

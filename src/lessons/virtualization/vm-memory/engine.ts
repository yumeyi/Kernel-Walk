import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/** Sizes in MB. */
export const HOST_MB = 8192;
export const CONFIG_MB = 3072;
export const SLOTS = 4;
export const STEP_MB = 256;
export const MIN_DEMAND = 256;
/**
 * Memory per VM that holds identical contents across VMs (guest OS image, zero pages).
 * Half of the 512 MB a VM starts with: the rest is the guest's own data, which KSM cannot merge.
 */
export const KSM_DUP_MB = 256;
/** What a guest write to merged pages un-shares per action. */
export const COW_MB = 128;

export type Action =
  | { kind: 'start'; vm: number }
  | { kind: 'stop'; vm: number }
  | { kind: 'demand'; vm: number; delta: number }
  | { kind: 'balloon'; vm: number; delta: number }
  | { kind: 'ksm'; on: boolean }
  | { kind: 'cow'; vm: number };

export interface Vm {
  running: boolean;
  /** The guest’s current working set. */
  demand: number;
  /** High-water mark: memory the guest has touched and the host has backed. Free in the guest, still held by the host. */
  touched: number;
  /** Memory the balloon driver has taken away from the guest. */
  balloon: number;
  /** Merged memory this VM has un-shared by writing to it. */
  unshared: number;
}
export interface State {
  vms: Vm[];
  ksm: boolean;
  /** The VM touched by the last action, for highlighting. */
  focus: number | null;
}

export const LIMITS = { maxActions: 40 } as const;

export function initialState(): State {
  return {
    vms: Array.from({ length: SLOTS }, () => ({
      running: false,
      demand: 0,
      touched: 0,
      balloon: 0,
      unshared: 0,
    })),
    ksm: false,
    focus: null,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Memory the guest can still use: configured size minus what the balloon holds. */
export const availableOf = (v: Vm): number => (v.running ? CONFIG_MB - v.balloon : 0);
/** Host memory actually backing this VM. */
export const residentOf = (v: Vm): number => (v.running ? Math.min(v.touched, availableOf(v)) : 0);
/** What the guest has to swap itself because the balloon left it too little memory. */
export const guestSwapOf = (v: Vm): number =>
  v.running ? Math.max(0, v.demand - availableOf(v)) : 0;
const dupOf = (v: Vm): number => Math.max(0, Math.min(KSM_DUP_MB, residentOf(v)) - v.unshared);

export interface Summary {
  running: number;
  committed: number;
  /** Committed over physical, as a ratio (1.5 = 150 %). */
  overcommit: number;
  resident: number;
  saved: number;
  hostUsed: number;
  hostSwap: number;
  guestSwap: number;
}

export function summarize(s: State): Summary {
  const running = s.vms.filter((v) => v.running);
  const resident = running.reduce((n, v) => n + residentOf(v), 0);
  const dups = running.map(dupOf);
  // Identical pages are kept once: every copy beyond the largest is saved.
  const saved =
    s.ksm && running.length > 1 ? dups.reduce((a, b) => a + b, 0) - Math.max(...dups) : 0;
  const hostUsed = resident - saved;
  const committed = running.length * CONFIG_MB;
  return {
    running: running.length,
    committed,
    overcommit: committed / HOST_MB,
    resident,
    saved,
    hostUsed,
    hostSwap: Math.max(0, hostUsed - HOST_MB),
    guestSwap: running.reduce((n, v) => n + guestSwapOf(v), 0),
  };
}

type R = {
  state: State;
  key: StringKey;
  params?: Record<string, string | number>;
  marks: string[];
};

/** How host swapping changed over one step: the view appends the matching sentence. */
export type SwapNote = 'starts' | 'stops' | 'now';
export function swapNoteOf(before: State, after: State): SwapNote | null {
  const a = summarize(before).hostSwap;
  const b = summarize(after).hostSwap;
  if (a === b) return null;
  return a === 0 ? 'starts' : b === 0 ? 'stops' : 'now';
}

function apply(s: State, a: Action): R {
  // a refused request changes no VM: drop the previous step's focus
  const refuse = (key: StringKey, params?: R['params']): R => ({
    state: s.focus === null ? s : { ...s, focus: null },
    key,
    params,
    marks: [],
  });
  const withVm = (i: number, v: Vm, patch?: Partial<State>): State => ({
    ...s,
    ...patch,
    focus: i,
    vms: s.vms.map((x, j) => (j === i ? v : x)),
  });
  const stats = (st: State) => {
    const m = summarize(st);
    return { used: m.hostUsed, swap: m.hostSwap, ratio: Math.round(m.overcommit * 100) };
  };

  if (a.kind === 'ksm') {
    if (s.ksm === a.on) return refuse('step.noop');
    // Toggling KSM unmerges (or re-merges) everything, so earlier copy-on-write breaks no longer count.
    const st: State = {
      ...s,
      ksm: a.on,
      focus: null,
      vms: s.vms.map((v) => ({ ...v, unshared: 0 })),
    };
    const m = summarize(st);
    return {
      state: st,
      // only identical pages across different VMs are merged: with fewer than two there is nothing
      key: !a.on ? 'step.ksmOff' : m.running < 2 ? 'step.ksmOnAlone' : 'step.ksmOn',
      params: { saved: m.saved, ...stats(st) },
      marks: ['ksm'],
    };
  }

  const i = a.vm;
  const v = s.vms[i];
  if (!v) return refuse('step.badvm');
  const vm = i + 1;

  switch (a.kind) {
    case 'start': {
      if (v.running) return refuse('step.running', { vm });
      const st = withVm(i, { running: true, demand: 512, touched: 512, balloon: 0, unshared: 0 });
      return {
        state: st,
        key: 'step.start',
        params: { vm, size: CONFIG_MB, ...stats(st) },
        marks: ['start'],
      };
    }
    case 'stop': {
      if (!v.running) return refuse('step.stopped', { vm });
      const st = withVm(i, { running: false, demand: 0, touched: 0, balloon: 0, unshared: 0 });
      return { state: st, key: 'step.stop', params: { vm, ...stats(st) }, marks: ['stop'] };
    }
    case 'demand': {
      if (!v.running) return refuse('step.stopped', { vm });
      const demand = clamp(v.demand + Math.round(a.delta), MIN_DEMAND, CONFIG_MB);
      if (demand === v.demand) return refuse('step.limit', { vm });
      const next = { ...v, demand, touched: Math.max(v.touched, demand) };
      const st = withVm(i, next);
      const gswap = guestSwapOf(st.vms[i]!);
      const params = {
        vm,
        demand,
        touched: residentOf(st.vms[i]!),
        avail: availableOf(st.vms[i]!),
        gswap,
        ...stats(st),
      };
      const up = demand > v.demand;
      // the guest reuses pages it touched before: the host backs nothing new
      const reuse = residentOf(st.vms[i]!) === residentOf(v);
      return {
        state: st,
        // past what the balloon leaves the guest, the growth is swapped by the guest, not backed
        key: up
          ? gswap > 0
            ? 'step.demandSwap'
            : reuse
              ? 'step.demandUpReuse'
              : 'step.demandUp'
          : // freed pages stay backed only if the host backs more than the new working set
            params.touched > demand
            ? 'step.demandDown'
            : gswap > 0
              ? 'step.demandDownSwap'
              : 'step.demandDownFit',
        params,
        marks: [
          up ? 'demand' : 'demand-down',
          ...(next.touched > v.touched ? ['touch'] : []),
          ...(gswap > 0 ? ['guest-swap'] : []),
        ],
      };
    }
    case 'balloon': {
      if (!v.running) return refuse('step.stopped', { vm });
      const balloon = clamp(v.balloon + Math.round(a.delta), 0, CONFIG_MB - STEP_MB);
      if (balloon === v.balloon) return refuse('step.limit', { vm });
      const st = withVm(i, { ...v, balloon });
      const gs = guestSwapOf(st.vms[i]!);
      const params = { vm, balloon, avail: availableOf(st.vms[i]!), gswap: gs, ...stats(st) };
      const up = balloon > v.balloon;
      return {
        state: st,
        key: up
          ? gs > 0
            ? 'step.balloonSwap'
            : 'step.balloonUp'
          : // a partial deflate can still leave the guest less than its working set
            gs > 0
            ? 'step.balloonDownSwap'
            : // the pages handed back were never touched: nothing new is backed
              residentOf(st.vms[i]!) === residentOf(v)
              ? 'step.balloonDownNoBacking'
              : 'step.balloonDown',
        params,
        marks: ['balloon', up ? 'balloon-up' : 'balloon-down', ...(gs > 0 ? ['guest-swap'] : [])],
      };
    }
    case 'cow': {
      // A page is merged only if another running VM holds an identical one.
      const others = s.vms.some((o, j) => j !== i && o.running && dupOf(o) > 0);
      if (!v.running || !s.ksm || !others || dupOf(v) === 0) return refuse('step.nocow');
      const unshared = v.unshared + Math.min(COW_MB, dupOf(v));
      const st = withVm(i, { ...v, unshared });
      // Only copies another VM still shares were saving memory, so the loss can be 0.
      const lost = summarize(s).saved - summarize(st).saved;
      return {
        state: st,
        key: lost > 0 ? 'step.cow' : 'step.cowNoLoss',
        params: { vm, mb: lost, ...stats(st) },
        marks: ['cow'],
      };
    }
  }
}

/** Pure reducer over the action log; invalid or no-op requests leave the state unchanged. */
export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      // a step that starts, stops or changes host swapping says so and lights the swap lines
      const note = swapNoteOf(state, r.state);
      return note
        ? {
            state: r.state,
            narration: { key: r.key, params: { ...r.params, swapNote: note } },
            marks: [...r.marks, 'host-swap'],
          }
        : { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Device = 'disk' | 'net';
export const DEVICES: Device[] = ['disk', 'net'];

export type Action =
  | { kind: 'submit' }
  | { kind: 'admit' }
  | { kind: 'dispatch' }
  | { kind: 'timeout' }
  | { kind: 'io'; device: Device }
  | { kind: 'ioDone'; device: Device }
  | { kind: 'swapOut' }
  | { kind: 'swapIn' }
  | { kind: 'exit' };

export interface State {
  /** Jobs waiting on disk to be admitted (job pool). */
  jobs: number[];
  ready: number[];
  running: number | null;
  devices: Record<Device, number[]>;
  /** Ready processes swapped out to disk. */
  swapped: number[];
  finished: number[];
  nextPid: number;
  /** Process touched by the last action. */
  last: number | null;
}

/** The degree of multiprogramming: how many processes fit in memory at once. */
export const LIMITS = { maxActions: 50, memory: 3, maxJobs: 8 } as const;

export const initialState = (): State => ({
  jobs: [],
  ready: [],
  running: null,
  devices: { disk: [], net: [] },
  swapped: [],
  finished: [],
  nextPid: 1,
  last: null,
});

export const inMemory = (s: State) =>
  s.ready.length + (s.running === null ? 0 : 1) + s.devices.disk.length + s.devices.net.length;

type Result = {
  state: State;
  key: StringKey;
  params?: Record<string, string | number>;
  marks: string[];
};

function apply(s: State, a: Action): Result {
  // a refused request returns at its handler's guard: light that line (Fix16 L-U03-V-02)
  const no = (key: StringKey, params?: Record<string, string | number>): Result => ({
    state: { ...s, last: null },
    key,
    params,
    marks: [`${a.kind}-no`],
  });
  switch (a.kind) {
    case 'submit': {
      if (s.jobs.length >= LIMITS.maxJobs) return no('no.jobsFull', { n: LIMITS.maxJobs });
      return {
        state: { ...s, jobs: [...s.jobs, s.nextPid], nextPid: s.nextPid + 1, last: s.nextPid },
        key: 'ok.submit',
        params: { p: `P${s.nextPid}` },
        marks: ['submit'],
      };
    }
    case 'admit': {
      if (s.jobs.length === 0) return no('no.noJobs');
      if (inMemory(s) >= LIMITS.memory) return no('no.memoryFull', { n: LIMITS.memory });
      const [p, ...rest] = s.jobs;
      return {
        state: { ...s, jobs: rest, ready: [...s.ready, p!], last: p! },
        key: 'ok.admit',
        params: { p: `P${p}`, mem: inMemory(s) + 1, max: LIMITS.memory },
        marks: ['admit'],
      };
    }
    case 'dispatch': {
      if (s.running !== null) return no('no.cpuBusy', { p: `P${s.running}` });
      if (s.ready.length === 0) return no('no.noReady');
      const [p, ...rest] = s.ready;
      return {
        state: { ...s, ready: rest, running: p!, last: p! },
        key: 'ok.dispatch',
        params: { p: `P${p}` },
        marks: ['dispatch'],
      };
    }
    case 'timeout': {
      if (s.running === null) return no('no.cpuIdle');
      const p = s.running;
      return {
        state: { ...s, running: null, ready: [...s.ready, p], last: p },
        key: 'ok.timeout',
        params: { p: `P${p}` },
        marks: ['timeout'],
      };
    }
    case 'io': {
      if (s.running === null) return no('no.cpuIdle');
      const p = s.running;
      return {
        state: {
          ...s,
          running: null,
          devices: { ...s.devices, [a.device]: [...s.devices[a.device], p] },
          last: p,
        },
        key: `ok.io.${a.device}` as StringKey,
        params: { p: `P${p}` },
        marks: ['io'],
      };
    }
    case 'ioDone': {
      const q = s.devices[a.device];
      if (q.length === 0) return no(`no.deviceEmpty.${a.device}` as StringKey);
      const [p, ...rest] = q;
      return {
        state: {
          ...s,
          devices: { ...s.devices, [a.device]: rest },
          ready: [...s.ready, p!],
          last: p!,
        },
        key: 'ok.ioDone',
        params: { p: `P${p}` },
        marks: ['ioDone'],
      };
    }
    case 'swapOut': {
      if (s.ready.length === 0) return no('no.nothingToSwap');
      const p = s.ready[s.ready.length - 1]!;
      return {
        state: { ...s, ready: s.ready.slice(0, -1), swapped: [...s.swapped, p], last: p },
        key: 'ok.swapOut',
        params: { p: `P${p}` },
        marks: ['swapOut'],
      };
    }
    case 'swapIn': {
      if (s.swapped.length === 0) return no('no.nothingSwapped');
      if (inMemory(s) >= LIMITS.memory) return no('no.memoryFull', { n: LIMITS.memory });
      const [p, ...rest] = s.swapped;
      return {
        state: { ...s, swapped: rest, ready: [...s.ready, p!], last: p! },
        key: 'ok.swapIn',
        params: { p: `P${p}` },
        marks: ['swapIn'],
      };
    }
    case 'exit': {
      if (s.running === null) return no('no.cpuIdle');
      const p = s.running;
      return {
        state: { ...s, running: null, finished: [...s.finished, p], last: p },
        key: 'ok.exit',
        params: { p: `P${p}` },
        marks: ['exit'],
      };
    }
  }
}

export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

/** Every process is in exactly one place; used by tests. */
export function allPids(s: State): number[] {
  return [
    ...s.jobs,
    ...s.ready,
    ...(s.running === null ? [] : [s.running]),
    ...s.devices.disk,
    ...s.devices.net,
    ...s.swapped,
    ...s.finished,
  ].sort((a, b) => a - b);
}

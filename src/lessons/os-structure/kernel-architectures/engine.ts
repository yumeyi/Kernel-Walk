import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Arch = 'mono' | 'layered' | 'micro' | 'modular' | 'hybrid';
export const ARCHS: Arch[] = ['mono', 'layered', 'micro', 'modular', 'hybrid'];

/** Where the code of a hop runs. */
export type Domain = 'app' | 'kernel' | 'fs' | 'drv' | 'hw';

/** Illustrative unit costs in nanoseconds (order of magnitude, not measurements). */
export const COST = { call: 5, mode: 100, ctx: 400, msg: 150, irp: 30, layer: 20 } as const;

interface Hop {
  key: StringKey;
  /** The code mark of the line(s) this hop runs: the key with `-` for `.` (`micro.send` → `micro-send`). */
  mark: string;
  at: Domain;
  /** True when the hop only happens if the data is not already in the page cache. */
  disk?: boolean;
  mode?: number;
  ctx?: number;
  msg?: number;
  call?: number;
  /** Packet-style requests passed between kernel components (hybrid). */
  irp?: number;
  /** Per-layer parameter checking/copying (layered). */
  layer?: number;
}

const H = (key: string, at: Domain, rest: Omit<Hop, 'key' | 'at' | 'mark'> = {}): Hop => ({
  key: key as StringKey,
  mark: key.replace('.', '-'),
  at,
  ...rest,
});

export const HOPS: Record<Arch, Hop[]> = {
  mono: [
    H('mono.trap', 'kernel', { mode: 1 }),
    H('mono.vfs', 'kernel', { call: 1 }),
    H('mono.cache', 'kernel', { call: 1 }),
    H('mono.driver', 'kernel', { call: 1, disk: true }),
    H('mono.hw', 'hw', { disk: true }),
    H('mono.ret', 'app', { mode: 1 }),
  ],
  layered: [
    H('layered.trap', 'kernel', { mode: 1 }),
    H('layered.syscall', 'kernel', { call: 1, layer: 1 }),
    H('layered.file', 'kernel', { call: 1, layer: 1 }),
    H('layered.block', 'kernel', { call: 1, layer: 1, disk: true }),
    H('layered.driver', 'kernel', { call: 1, layer: 1, disk: true }),
    H('layered.hw', 'hw', { disk: true }),
    H('layered.ret', 'app', { mode: 1 }),
  ],
  micro: [
    H('micro.send', 'kernel', { mode: 1, msg: 1 }),
    H('micro.fs', 'fs', { mode: 1, ctx: 1 }),
    H('micro.fsDisk', 'kernel', { mode: 1, msg: 1, disk: true }),
    H('micro.drv', 'drv', { mode: 1, ctx: 1, disk: true }),
    // The driver's system call enters and leaves the kernel: two mode switches.
    H('micro.hw', 'hw', { mode: 2, disk: true }),
    H('micro.drvReply', 'kernel', { mode: 1, msg: 1, disk: true }),
    H('micro.fsBack', 'fs', { mode: 1, ctx: 1, disk: true }),
    H('micro.fsReply', 'kernel', { mode: 1, msg: 1 }),
    H('micro.app', 'app', { mode: 1, ctx: 1 }),
  ],
  modular: [
    H('modular.trap', 'kernel', { mode: 1 }),
    H('modular.vfs', 'kernel', { call: 1 }),
    H('modular.fsModule', 'kernel', { call: 1 }),
    H('modular.drvModule', 'kernel', { call: 1, disk: true }),
    H('modular.hw', 'hw', { disk: true }),
    H('modular.ret', 'app', { mode: 1 }),
  ],
  hybrid: [
    H('hybrid.trap', 'kernel', { mode: 1 }),
    H('hybrid.io', 'kernel', { call: 1, irp: 1 }),
    H('hybrid.fs', 'kernel', { call: 1 }),
    H('hybrid.disk', 'kernel', { call: 1, irp: 1, disk: true }),
    H('hybrid.hw', 'hw', { disk: true }),
    H('hybrid.complete', 'kernel', { irp: 1, disk: true }),
    H('hybrid.ret', 'app', { mode: 1 }),
  ],
};

export interface State {
  arch: Arch;
  cached: boolean;
  at: Domain;
  mode: number;
  ctx: number;
  msg: number;
  call: number;
  irp: number;
  ns: number;
  /** Which hop (index into the filtered list) we are at. */
  hop: number;
  hops: number;
  /** Number of components that must be trusted to run in kernel mode for this request. */
  kernelComponents: number;
}

export interface Totals {
  mode: number;
  ctx: number;
  msg: number;
  call: number;
  irp: number;
  ns: number;
}

export function path(arch: Arch, cached: boolean): Hop[] {
  return HOPS[arch].filter((h) => !(cached && h.disk));
}

const nsOf = (h: Hop) =>
  (h.mode ?? 0) * COST.mode +
  (h.ctx ?? 0) * COST.ctx +
  (h.msg ?? 0) * COST.msg +
  (h.call ?? 0) * COST.call +
  (h.irp ?? 0) * COST.irp +
  (h.layer ?? 0) * COST.layer;

export function totals(arch: Arch, cached: boolean): Totals {
  const t: Totals = { mode: 0, ctx: 0, msg: 0, call: 0, irp: 0, ns: 0 };
  for (const h of path(arch, cached)) {
    t.mode += h.mode ?? 0;
    t.ctx += h.ctx ?? 0;
    t.msg += h.msg ?? 0;
    t.call += h.call ?? 0;
    t.irp += h.irp ?? 0;
    t.ns += nsOf(h);
  }
  return t;
}

/** Components whose bugs can crash the whole system, for the request’s path. */
export const KERNEL_COMPONENTS: Record<Arch, number> = {
  mono: 4,
  layered: 5,
  micro: 1,
  modular: 4,
  hybrid: 4,
};

export function simulate(arch: Arch, cached: boolean): Trace<State, StringKey> {
  const hops = path(arch, cached);
  let s: State = {
    arch,
    cached,
    at: 'app',
    mode: 0,
    ctx: 0,
    msg: 0,
    call: 0,
    irp: 0,
    ns: 0,
    hop: 0,
    hops: hops.length,
    kernelComponents: KERNEL_COMPONENTS[arch],
  };
  const steps: Step<State, StringKey>[] = [
    {
      state: s,
      narration: { key: `init.${arch}` as StringKey, params: { cached: cached ? 1 : 0 } },
      marks: ['init'],
    },
  ];
  hops.forEach((h, i) => {
    s = {
      ...s,
      at: h.at,
      mode: s.mode + (h.mode ?? 0),
      ctx: s.ctx + (h.ctx ?? 0),
      msg: s.msg + (h.msg ?? 0),
      call: s.call + (h.call ?? 0),
      irp: s.irp + (h.irp ?? 0),
      ns: s.ns + nsOf(h),
      hop: i + 1,
    };
    steps.push({ state: s, narration: { key: h.key }, marks: [h.mark] });
  });
  steps.push({
    state: s,
    narration: {
      key: 'step.done',
      params: { mode: s.mode, ctx: s.ctx, msg: s.msg + s.irp, call: s.call, ns: s.ns },
    },
    marks: ['done'],
  });
  return steps;
}

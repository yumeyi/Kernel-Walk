import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Three ways to find "which frame holds page vpn of process pid" without a page table that is
 * indexed by virtual page number (which would be huge for a sparse 64-bit address space):
 *   hashed         – one hash table per process; bucket = vpn mod B; chain of (vpn → frame) nodes
 *   inverted       – one entry per physical frame holding (pid, vpn); linear search for a match
 *   inverted-hash  – the inverted table plus one global hash anchor table; bucket = (vpn + pid) mod B,
 *                    and entries of the same bucket are chained through the inverted table
 * All three describe the same machine (the `frames` array), so their probe counts can be compared.
 */

export const LIMITS = {
  minFrames: 2,
  maxFrames: 8,
  maxBuckets: 8,
  maxPid: 3,
  maxVpn: 2 ** 20 - 1,
  maxAccesses: 12,
} as const;

/** Large page numbers read better in hex; narration, stage and results all use this. */
export const hex = (v: number) => (v > 999 ? `0x${v.toString(16).toUpperCase()}` : String(v));

export const MODES = ['hashed', 'inverted', 'inverted-hash'] as const;
export type Mode = (typeof MODES)[number];

export interface Slot {
  pid: number;
  vpn: number;
}

export interface Access {
  pid: number;
  vpn: number;
}

export interface Machine {
  buckets: number;
  /** One element per physical frame; null = free frame. */
  frames: (Slot | null)[];
  accesses: Access[];
}

export type Stage = 'idle' | 'hash' | 'probe' | 'hit' | 'fault';

export interface HashState {
  index: number;
  stage: Stage;
  access: Access | null;
  /** Bucket computed by the hash (hash modes only). */
  bucket: number | null;
  /** Frames on the chain / scan path that will be compared, in order. */
  path: number[];
  /** Frames compared so far for the current access. */
  probed: number[];
  frame: number | null;
  results: { access: Access; frame: number | null; probes: number }[];
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(m: Machine): Machine {
  const n = clampInt(m?.frames?.length ?? LIMITS.minFrames, LIMITS.minFrames, LIMITS.maxFrames);
  const seen = new Set<string>();
  const frames = Array.from({ length: n }, (_, i) => {
    const s = m?.frames?.[i];
    if (!s) return null;
    const slot = {
      pid: clampInt(s.pid, 1, LIMITS.maxPid),
      vpn: clampInt(s.vpn, 0, LIMITS.maxVpn),
    };
    const key = `${slot.pid}:${slot.vpn}`;
    // A page lives in at most one frame (no aliasing in this model), so a duplicate is dropped.
    if (seen.has(key)) return null;
    seen.add(key);
    return slot;
  });
  return {
    buckets: clampInt(m?.buckets ?? 1, 1, LIMITS.maxBuckets),
    frames,
    accesses: (m?.accesses ?? []).slice(0, LIMITS.maxAccesses).map((a) => ({
      pid: clampInt(a.pid, 1, LIMITS.maxPid),
      vpn: clampInt(a.vpn, 0, LIMITS.maxVpn),
    })),
  };
}

/** Hash of a hashed (per-process) table: only the page number is hashed. */
export const hashVpn = (vpn: number, buckets: number) => vpn % buckets;
/** Hash of the global anchor table of an inverted table: the pid must take part. */
export const hashKey = (pid: number, vpn: number, buckets: number) => (vpn + pid) % buckets;

export function bucketOf(mode: Mode, a: Access, buckets: number): number | null {
  if (mode === 'hashed') return hashVpn(a.vpn, buckets);
  if (mode === 'inverted-hash') return hashKey(a.pid, a.vpn, buckets);
  return null;
}

/** Frames whose entries are compared, in order, for this access (stops are applied by simulate). */
export function pathFor(mode: Mode, m: Machine, a: Access): number[] {
  const b = bucketOf(mode, a, m.buckets);
  const out: number[] = [];
  m.frames.forEach((s, f) => {
    if (mode === 'inverted') out.push(f);
    else if (s && mode === 'hashed' && s.pid === a.pid && hashVpn(s.vpn, m.buckets) === b)
      out.push(f);
    else if (s && mode === 'inverted-hash' && hashKey(s.pid, s.vpn, m.buckets) === b) out.push(f);
  });
  return out;
}

const matches = (s: Slot | null, a: Access) => !!s && s.pid === a.pid && s.vpn === a.vpn;

/** Parses "1:12, 2:0x1F"; unparsable groups are skipped. */
export function parseAccesses(text: string): Access[] {
  const out: Access[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const m = /^\s*(\d+)\s*[: ]\s*(0x[0-9a-f]+|\d+)\s*$/i.exec(g);
    if (m) out.push({ pid: Number(m[1]), vpn: Number(m[2]) });
  }
  return out;
}

// i18n-ok: written back into the input box, which parses commas
export const formatAccesses = (list: Access[]) => list.map((a) => `${a.pid}:${a.vpn}`).join(', ');

/** Number of table entries the structure needs (excluding bucket heads), for the size comparison. */
export function tableEntries(mode: Mode, m: Machine): number {
  return mode === 'hashed' ? m.frames.filter(Boolean).length : m.frames.length;
}

export function metrics(trace: Trace<HashState, StringKey>) {
  const r = trace.at(-1)!.state.results;
  const probes = r.reduce((s, x) => s + x.probes, 0);
  return {
    accesses: r.length,
    probes,
    average: r.length ? probes / r.length : 0,
    worst: r.reduce((w, x) => Math.max(w, x.probes), 0),
    faults: r.filter((x) => x.frame === null).length,
  };
}

const MARKS = {
  hashed: { start: 'h-hash', walk: 'h-walk', hit: 'h-hit', fault: 'h-fault' },
  'inverted-hash': { start: 'ih-hash', walk: 'ih-walk', hit: 'ih-hit', fault: 'ih-fault' },
  inverted: { start: 'i-scan', walk: 'i-scan', hit: 'i-hit', fault: 'i-fault' },
} as const;

export function simulate(raw: Machine, mode: Mode): Trace<HashState, StringKey> {
  const m = normalize(raw);
  const mk = MARKS[mode];
  const base: HashState = {
    index: -1,
    stage: 'idle',
    access: null,
    bucket: null,
    path: [],
    probed: [],
    frame: null,
    results: [],
  };
  const steps: Step<HashState, StringKey>[] = [
    {
      state: base,
      narration: {
        key: m.accesses.length === 0 ? 'step.empty' : (`step.start.${mode}` as StringKey),
        params: { frames: m.frames.length, n: m.buckets },
      },
      marks: [],
    },
  ];
  let results = base.results;
  m.accesses.forEach((access, index) => {
    const bucket = bucketOf(mode, access, m.buckets);
    const path = pathFor(mode, m, access);
    const common = { index, access, bucket, path, results };
    const who = { pid: access.pid, vpn: hex(access.vpn) };
    steps.push({
      state: { ...base, ...common, stage: 'hash' },
      narration:
        mode === 'inverted'
          ? { key: 'step.scan', params: who }
          : {
              key: `step.hash.${mode}` as StringKey,
              params: { ...who, b: bucket!, B: m.buckets, n: path.length },
            },
      marks: [mk.start],
    });
    const probed: number[] = [];
    for (const [i, f] of path.entries()) {
      const lastOne = i === path.length - 1;
      probed.push(f);
      const slot = m.frames[f] ?? null;
      if (matches(slot, access)) {
        results = [...results, { access, frame: f, probes: probed.length }];
        steps.push({
          state: { ...base, ...common, stage: 'hit', probed: [...probed], frame: f, results },
          // a hashed-table node maps one page of this process to a frame; the other modes compare (pid, page)
          narration: {
            key: mode === 'hashed' ? 'step.hit.hashed' : 'step.hit',
            params: { ...who, f, n: probed.length },
          },
          marks: [mk.hit],
        });
        return;
      }
      steps.push({
        state: { ...base, ...common, stage: 'probe', probed: [...probed] },
        // the last entry of the chain (or table) has no “next”
        narration: slot
          ? {
              key:
                mode === 'hashed'
                  ? lastOne
                    ? 'step.missLast.hashed'
                    : 'step.miss.hashed'
                  : lastOne
                    ? 'step.missLast'
                    : 'step.miss',
              params: { f, spid: slot.pid, svpn: hex(slot.vpn), vpn: who.vpn },
            }
          : { key: lastOne ? 'step.freeLast' : 'step.free', params: { f } },
        marks: [mk.walk],
      });
    }
    results = [...results, { access, frame: null, probes: probed.length }];
    steps.push({
      state: { ...base, ...common, stage: 'fault', probed: [...probed], results },
      narration: {
        key:
          probed.length === 0
            ? 'step.faultEmpty'
            : probed.length === 1
              ? 'step.faultOne'
              : 'step.fault',
        params: { ...who, k: probed.length },
      },
      marks: [mk.fault],
    });
  });
  return steps;
}

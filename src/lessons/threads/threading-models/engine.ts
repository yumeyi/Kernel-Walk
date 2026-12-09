import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

export const MODELS = ['manyToOne', 'oneToOne', 'manyToMany', 'twoLevel'] as const;
export type Model = (typeof MODELS)[number];

export interface Burst {
  kind: 'cpu' | 'io';
  len: number;
}
export interface ThreadSpec {
  bursts: Burst[];
  /** Two-level model only: this user thread gets its own kernel thread. */
  bound: boolean;
}
export interface Input {
  model: Model;
  cores: number;
  /** Kernel threads shared by the unbound user threads (many-to-many / two-level). */
  pool: number;
  threads: ThreadSpec[];
}

export const LIMITS = {
  threads: 6,
  bursts: 6,
  burstLen: 9,
  cores: 4,
  pool: 4,
  maxTicks: 400,
} as const;

/** waiting = no kernel thread yet; queued = has a kernel thread, waits for a core. */
export type ThreadState = 'waiting' | 'queued' | 'running' | 'blocked' | 'done';
export interface ThreadView {
  id: number;
  state: ThreadState;
  /** Kernel thread currently carrying this user thread. */
  klt: number | null;
  burst: number;
  left: number;
}
export interface KltView {
  id: number;
  /** Group of user threads that may use this kernel thread. */
  group: number;
  thread: number | null;
}
export interface State {
  time: number;
  threads: ThreadView[];
  /** Each thread’s state during the tick that just ran (used by the per-tick timeline). */
  tickStates: ThreadState[];
  klts: KltView[];
  /** User-thread id on each core, or null when idle. */
  cores: (number | null)[];
  busy: number;
  /** Ticks with an idle core while some user thread had no kernel thread to run on. */
  stall: number;
  peak: number;
  finished: boolean;
  truncated: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : lo;

/** Parse "C3 I4 C2" (C = compute on a core, I = blocking system call). Returns null if malformed. */
export function parseBursts(text: string): Burst[] | null {
  const out: Burst[] = [];
  for (const tok of text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)) {
    const m = /^([cCiI])(\d+)$/.exec(tok);
    if (!m) return null;
    const kind = m[1]!.toLowerCase() === 'c' ? 'cpu' : 'io';
    const len = clamp(Number(m[2]), 1, LIMITS.burstLen);
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.len = Math.min(LIMITS.burstLen, last.len + len);
    else out.push({ kind, len });
  }
  return out.length > 0 && out.length <= LIMITS.bursts ? out : null;
}
export const formatBursts = (b: readonly Burst[]) =>
  b.map((x) => `${x.kind === 'cpu' ? 'C' : 'I'}${x.len}`).join(' ');

/** Defensive copy that enforces LIMITS so the engine never has to throw. */
function normalize(input: Input): Input {
  const threads = input.threads.slice(0, LIMITS.threads).map((t) => {
    const bursts: Burst[] = [];
    for (const b of t.bursts.slice(0, LIMITS.bursts)) {
      const len = clamp(b.len, 1, LIMITS.burstLen);
      const last = bursts[bursts.length - 1];
      if (last && last.kind === b.kind) last.len = Math.min(LIMITS.burstLen, last.len + len);
      else bursts.push({ kind: b.kind === 'io' ? 'io' : 'cpu', len });
    }
    return {
      bursts: bursts.length ? bursts : [{ kind: 'cpu' as const, len: 1 }],
      bound: !!t.bound,
    };
  });
  return {
    model: MODELS.includes(input.model) ? input.model : 'oneToOne',
    cores: clamp(input.cores, 1, LIMITS.cores),
    pool: clamp(input.pool, 1, LIMITS.pool),
    threads,
  };
}

/** Which kernel-thread group each user thread belongs to, and how many kernel threads each group has. */
export function layout(input: Input): { groupOf: number[]; groupSize: number[] } {
  const n = input.threads.length;
  switch (input.model) {
    case 'manyToOne':
      return { groupOf: Array(n).fill(0), groupSize: [1] };
    case 'oneToOne':
      return { groupOf: input.threads.map((_, i) => i), groupSize: Array(n).fill(1) };
    case 'manyToMany':
      return { groupOf: Array(n).fill(0), groupSize: [input.pool] };
    case 'twoLevel': {
      const groupSize = [input.pool];
      const groupOf = input.threads.map((t) => {
        if (!t.bound) return 0;
        groupSize.push(1);
        return groupSize.length - 1;
      });
      return { groupOf, groupSize };
    }
  }
}

/** Thread names as an array param: `t` joins them with the locale's list separator. */
const list = (ids: number[]) => ids.map((i) => `T${i}`);

export function simulate(raw: Input): Trace<State, StringKey> {
  const input = normalize(raw);
  const { groupOf, groupSize } = layout(input);
  const n = input.threads.length;

  const klts: KltView[] = [];
  groupSize.forEach((size, group) => {
    for (let k = 0; k < size; k++) klts.push({ id: klts.length, group, thread: null });
  });
  const th: ThreadView[] = input.threads.map((t, id) => ({
    id,
    state: 'waiting',
    klt: null,
    burst: 0,
    left: t.bursts[0]!.len,
  }));
  const cores: (number | null)[] = Array(input.cores).fill(null);
  const coreQueue: number[] = []; // user threads that hold a kernel thread and wait for a core, FIFO
  let busy = 0;
  let stall = 0;
  let peak = 0;
  let time = 0;

  const snap = (
    finished: boolean,
    truncated: boolean,
    tickStates: ThreadState[] = th.map((t) => t.state),
  ): State => ({
    time,
    threads: th.map((t) => ({ ...t })),
    tickStates,
    klts: klts.map((k) => ({ ...k })),
    cores: [...cores],
    busy,
    stall,
    peak,
    finished,
    truncated,
  });
  const steps: Step<State, StringKey>[] = [
    {
      state: snap(false, false),
      narration: {
        key: `init.${input.model}` as StringKey,
        params: { n, cores: input.cores, k: klts.length },
      },
      marks: ['init'],
    },
  ];

  const kind = (t: ThreadView) => input.threads[t.id]!.bursts[t.burst]!.kind;
  const stuckIn = (group: number) =>
    th.filter((t) => t.state === 'waiting' && groupOf[t.id] === group).map((t) => t.id);

  while (time < LIMITS.maxTicks && th.some((t) => t.state !== 'done')) {
    const dispatched: number[] = [];
    const blocked: { id: number; klt: number; stuck: number[] }[] = [];
    const woke: number[] = [];
    const done: number[] = [];

    const startBurst = (t: ThreadView) => {
      if (kind(t) === 'io') {
        t.state = 'blocked';
        blocked.push({ id: t.id, klt: t.klt!, stuck: [] });
      } else {
        t.state = 'queued';
        coreQueue.push(t.id);
      }
    };

    // 1. Free kernel threads pick the lowest-numbered waiting user thread of their group.
    for (const k of klts) {
      if (k.thread !== null) continue;
      const next = th.find((t) => t.state === 'waiting' && groupOf[t.id] === k.group);
      if (!next) continue;
      k.thread = next.id;
      next.klt = k.id;
      dispatched.push(next.id);
      startBurst(next);
    }
    // 2. Idle cores take queued kernel threads in FIFO order; running ones keep their core.
    for (let c = 0; c < cores.length; c++) {
      if (cores[c] !== null || coreQueue.length === 0) continue;
      const id = coreQueue.shift()!;
      cores[c] = id;
      th[id]!.state = 'running';
    }
    // 3. Execute one tick.
    const tickStates = th.map((t) => t.state);
    const running = th.filter((t) => t.state === 'running');
    peak = Math.max(peak, running.length);
    busy += running.length;
    if (running.length < cores.length && th.some((t) => t.state === 'waiting')) stall++;
    for (const t of th) if (t.state === 'running' || t.state === 'blocked') t.left--;
    time++;

    // 4. Burst boundaries.
    for (const t of th) {
      if ((t.state !== 'running' && t.state !== 'blocked') || t.left > 0) continue;
      const wasIo = t.state === 'blocked';
      const core = cores.indexOf(t.id);
      if (core >= 0) cores[core] = null;
      const bursts = input.threads[t.id]!.bursts;
      if (t.burst + 1 >= bursts.length) {
        t.state = 'done';
        klts[t.klt!]!.thread = null;
        t.klt = null;
        done.push(t.id);
        continue;
      }
      t.burst++;
      t.left = bursts[t.burst]!.len;
      if (wasIo) woke.push(t.id);
      startBurst(t);
      // A thread that continues straight into its next burst keeps the core it just left.
      // (Only io → cpu or cpu → io alternate, so the core is always released here.)
    }

    // A one-tick I/O burst can start and end within this tick: that thread already woke (or finished)
    // and is reported as such, not as one that just entered a blocking call.
    for (let i = blocked.length - 1; i >= 0; i--)
      if (th[blocked[i]!.id]!.state !== 'blocked') blocked.splice(i, 1);
    // Which threads are stuck is only known once this tick's transitions are done.
    for (const b of blocked) {
      const g = groupOf[b.id]!;
      const free = klts.some((k) => k.group === g && k.thread === null);
      b.stuck = free ? [] : stuckIn(g);
    }

    const key = ((): {
      key: StringKey;
      marks: string[];
      params: Params;
    } => {
      // events happen during the tick that just ran, from time − 1 to time
      const p = { t: time, from: time - 1 };
      // name the blocked threads in id order
      blocked.sort((x, y) => x.id - y.id);
      // What else happened in the same tick: the view appends a sentence for each
      // (`extraNarration`), and its code line is highlighted too.
      const alsoWoke: Params = woke.length ? { alsoWoke: list(woke) } : {};
      if (blocked.length > 0) {
        // Only the threads whose blocking call took the last kernel thread of their group cause
        // the stall; a bound thread's own kernel thread was never usable by anyone else.
        const causes = blocked.filter((x) => x.stuck.length > 0);
        const others = blocked.filter((x) => x.stuck.length === 0);
        const named = causes.length > 0 ? causes : blocked;
        const stuck = [...new Set(causes.flatMap((x) => x.stuck))].sort((x, y) => x - y);
        // several threads may enter a blocking call in the same tick: name all of them
        const many = named.length > 1;
        return {
          key:
            causes.length > 0
              ? many
                ? 'tick.blockStallMany'
                : 'tick.blockStall'
              : many
                ? 'tick.blockMany'
                : 'tick.block',
          marks: ['syscall', ...(woke.length ? ['wake'] : []), ...(done.length ? ['finish'] : [])],
          params: {
            ...p,
            id: named[0]!.id,
            klt: named[0]!.klt,
            ids: list(stuck),
            blocked: list(named.map((x) => x.id)),
            klts: named.map((x) => `K${x.klt}`),
            ...(causes.length > 0 && others.length > 0
              ? {
                  alsoBlock: list(others.map((x) => x.id)),
                  alsoBlockKlts: others.map((x) => `K${x.klt}`),
                }
              : {}),
            ...(done.length ? { alsoDone: list(done) } : {}),
            ...alsoWoke,
          },
        };
      }
      if (done.length)
        return {
          key: done.length > 1 ? 'tick.doneMany' : 'tick.done',
          marks: [...(woke.length ? ['wake'] : []), 'finish'],
          params: { ...p, ids: list(done), ...alsoWoke },
        };
      if (woke.length)
        return {
          key: woke.length > 1 ? 'tick.wakeMany' : 'tick.wake',
          marks: ['wake'],
          params: { ...p, ids: list(woke) },
        };
      if (dispatched.length) {
        // A thread picked up in this tick may get a core in the same tick (it is computing
        // already) or wait for one (more kernel threads than cores).
        const ran = dispatched.filter((id) => tickStates[id] === 'running');
        const queued = dispatched.filter((id) => tickStates[id] === 'queued');
        return {
          key: dispatched.length > 1 ? 'tick.dispatch' : 'tick.dispatchOne',
          marks: ran.length ? ['dispatch', 'run'] : ['dispatch'],
          params: {
            ...p,
            ids: list(dispatched),
            ...(ran.length ? { dispRun: list(ran) } : {}),
            ...(queued.length ? { dispWait: list(queued) } : {}),
          },
        };
      }
      if (running.length === 0) {
        // Threads that could compute but have no kernel thread (it sleeps in another thread's
        // blocking call) are the point of many-to-one: do not say everyone is blocked.
        const stuck = th.filter((_, i) => tickStates[i] === 'waiting').map((t) => t.id);
        if (stuck.length === 0) return { key: 'tick.idle', marks: ['syscall'], params: p };
        // the kernel threads those threads could use: all asleep in blocking calls
        const groups = new Set(stuck.map((id) => groupOf[id]));
        const asleep = klts.filter((k) => groups.has(k.group)).map((k) => k.id);
        const one = stuck.length === 1;
        return asleep.length === 1
          ? {
              key: one ? 'tick.idleStuckOneK1' : 'tick.idleStuckK1',
              marks: ['syscall'],
              params: { ...p, ids: list(stuck), klt: asleep[0]! },
            }
          : {
              key: one ? 'tick.idleStuckOne' : 'tick.idleStuck',
              marks: ['syscall'],
              params: { ...p, ids: list(stuck), klts: asleep.map((k) => `K${k}`) },
            };
      }
      return {
        // one thread computing is not “each on its own core”
        key: running.length === 1 ? 'tick.runSingle' : 'tick.run',
        marks: ['run'],
        params: { ...p, ids: list(running.map((t) => t.id)) },
      };
    })();
    steps.push({
      state: snap(false, false, tickStates),
      narration: { key: key.key, params: key.params },
      marks: key.marks,
    });
  }

  const truncated = th.some((t) => t.state !== 'done');
  steps.push({
    state: snap(!truncated, truncated),
    narration: {
      key: truncated ? 'end.truncated' : 'end',
      params: { t: time, util: metrics(snap(true, truncated), input.cores).utilPct },
    },
    marks: ['finish'],
  });
  return steps;
}

export function metrics(s: State, cores: number) {
  const capacity = Math.max(1, s.time) * Math.max(1, cores);
  return {
    time: s.time,
    // multiply first: 29 / 200 × 100 in floating point is 14.4999…, not 14.5
    utilPct: Math.round((s.busy * 100) / capacity),
    stall: s.stall,
    peak: s.peak,
  };
}

/** Run the same workload under every model, for the comparison tab. */
export function compareModels(input: Input) {
  return MODELS.map((model) => {
    const trace = simulate({ ...input, model });
    const last = trace[trace.length - 1]!.state;
    return {
      model,
      ...metrics(last, Math.min(input.cores, LIMITS.cores)),
      truncated: last.truncated,
    };
  });
}

/**
 * Sentences the view appends to a tick's narration for what else happened in the same tick (one
 * per event, singular or plural by the number of threads), in the order they are told.
 */
export function extraNarration(params: Params | undefined): { key: StringKey; params: Params }[] {
  const out: { key: StringKey; params: Params }[] = [];
  const add = (field: string, one: StringKey, many: StringKey, extra: Params = {}) => {
    const ids = params?.[field];
    if (!Array.isArray(ids) || ids.length === 0) return;
    out.push({ key: ids.length > 1 ? many : one, params: { ids, ...extra } });
  };
  add('dispRun', 'tick.dispRunOne', 'tick.dispRun');
  add('dispWait', 'tick.dispWaitOne', 'tick.dispWait');
  add('alsoBlock', 'tick.alsoBlock', 'tick.alsoBlockMany', {
    klts: (params?.alsoBlockKlts as readonly string[] | undefined) ?? [],
  });
  add('alsoDone', 'tick.alsoDone', 'tick.alsoDoneMany');
  add('alsoWoke', 'tick.alsoWoke', 'tick.alsoWokeMany');
  return out;
}

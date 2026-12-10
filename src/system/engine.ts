import type { Step, Trace } from '@/engine/trace';
import type { CompId, ProcId } from './components';
import type { ListingId } from './listings';
import type { StringKey } from './strings';

export type { ProcId } from './components';
export type Cores = 1 | 2;
/** `absent`: no such process (yet); `new`: being created; `terminated`: exited (zombie). */
export type ProcStatus = 'absent' | 'new' | 'running' | 'ready' | 'waiting' | 'terminated';
/** `guest`: VMX non-root mode, the CPU runs a virtual machine's code (any guest privilege level). */
export type CpuMode = 'off' | 'firmware' | 'user' | 'kernel' | 'idle' | 'guest';
/** Kind of message: drives its color (control flow, data movement, or an interrupt). */
export type MessageKind = 'control' | 'data' | 'interrupt';
export type Tone = 'muted' | 'ok' | 'warn' | 'accent';

/** Architectural registers shown in the CPU panel (illustrative values, x86-64). */
export interface Regs {
  rip: string;
  rsp: string;
  rax: string;
  rdi: string;
  rsi: string;
  rdx: string;
  rflags: string;
  cr2: string;
  /**
   * CR3 normally follows the current task (derived in the view). Set it while the hardware value
   * differs, e.g. between switch_mm() and switch_to() in a context switch.
   */
  cr3?: string;
}
export const REG_NAMES = ['rip', 'rsp', 'rax', 'rdi', 'rsi', 'rdx', 'rflags', 'cr2'] as const;

/** A code listing and the marked lines to highlight. */
export interface CodeRef {
  listing: ListingId;
  marks: readonly string[];
}

export interface CpuState {
  mode: CpuMode;
  /** What the CPU is executing, as a string key (e.g. `run.p1`, `run.isr`). */
  running: StringKey;
}

export interface ProcState {
  status: ProcStatus;
  /** CPU index the process runs on, or is queued on. */
  cpu: number;
  /** Program name shown on the process box. */
  label: StringKey;
  /** PCB fields (illustrative values). */
  pid: number;
  /** Threads of one process: the shared process ID (TGID); `pid` is then the thread's TID. */
  tgid?: number;
  ppid: number;
  /** Physical address of the page-table root, loaded into CR3 when the process runs. */
  cr3: string;
  /** Open-file table, e.g. `3 → notes.txt (pos 0)`. Code-like, not translated. */
  fds: readonly string[];
  /** What a waiting process sleeps on. Set exactly while `status` is `waiting`. */
  waitOn?: StringKey;
  /** Scheduler bookkeeping shown for the timer scenario. */
  vruntimeMs?: number;
  /** Virtual address space (shown in the memory panel). */
  vm?: readonly VmRegion[];
}

export type QueueId = 'nvme.sq' | 'nvme.cq';

/** One mapping in a process's virtual address space (like a line of /proc/<pid>/maps). */
export interface VmRegion {
  start: string;
  end: string;
  /** e.g. `r-x`, `rw-`. */
  perm: string;
  /** Code-like name: a file, `[heap]`, `[stack]`, … */
  name: string;
  resident: 'yes' | 'partial' | 'no' | 'swapped' | 'cow' | 'shared';
}

/** A page-table entry being looked at in this step. */
export interface PteView {
  va: string;
  /** Raw 64-bit entry as hex, or a description of a swap entry. */
  raw: string;
  bits: Readonly<Record<'P' | 'RW' | 'US' | 'A' | 'D' | 'NX', boolean>>;
  pfn: string;
}

export interface TlbEntry {
  vpn: string;
  pfn: string;
  pcid: number;
  /** Code-like note such as `hello .text`. */
  what: string;
}

export interface CacheLine {
  addr: string;
  /** MESI state. */
  state: 'M' | 'E' | 'S' | 'I';
  what: string;
}

export interface Frame {
  pfn: string;
  use: StringKey;
  params?: Readonly<Record<string, string | number>>;
  tone: Tone;
}

/** User state saved on the kernel stack (pt_regs) when a task entered the kernel. */
export type PtRegs = Readonly<Pick<Regs, 'rip' | 'rsp' | 'rflags'>>;

/** A one-line status shown inside a component (RAM region contents, device state, …). */
export interface Cell {
  text: StringKey;
  params?: Readonly<Record<string, string | number>>;
  tone: Tone;
}

export interface Message {
  path: readonly CompId[];
  /** Code-like label (API name, bus transaction); never translated. */
  label: string;
  kind: MessageKind;
}

export const COUNTERS = [
  'syscall',
  'modeSwitch',
  'contextSwitch',
  'interrupt',
  'exception',
  'tlbMiss',
  'cacheMiss',
  'diskIo',
  'dmaBytes',
  'copyBytes',
] as const;
export type CounterId = (typeof COUNTERS)[number];
export type Counters = Readonly<Record<CounterId, number>>;

/**
 * What a CPU is busy with: a process, a kernel worker thread, its idle task, or (before any
 * process exists) nothing.
 */
export type Task = ProcId | 'kworker' | 'idle' | null;
export const isProc = (t: Task | undefined): t is ProcId => t === 'p1' || t === 'p2' || t === 'p3';

export interface SystemState {
  cores: Cores;
  cpus: readonly CpuState[];
  procs: Readonly<Record<ProcId, ProcState>>;
  /** Scenario-specific names for kernel slots and RAM regions. */
  labels: Readonly<Partial<Record<CompId, StringKey>>>;
  cells: Readonly<Partial<Record<CompId, Cell>>>;
  /** Device queues (entries are code-like text). */
  queues: Readonly<Partial<Record<QueueId, readonly string[]>>>;
  /** Message travelling in this step, if any. */
  message: Message | null;
  /** Earlier messages' paths, drawn faintly so the route so far stays visible. */
  trail: readonly (readonly CompId[])[];
  /** Components taking part in this step. */
  active: readonly CompId[];
  /** Lessons that explain this step (lesson ids). */
  lessons: readonly string[];
  /** Per CPU: registers, the code being executed and the call stack (innermost first). */
  regs: readonly Regs[];
  code: readonly (readonly CodeRef[])[];
  stack: readonly (readonly string[])[];
  /** The CPU this step is about (shown first in the CPU panel). */
  focus: number;
  /** Memory panel data. Lists are per CPU where noted; `pte` and `frames` carry over. */
  pte: PteView | null;
  frames: readonly Frame[];
  tlb: readonly (readonly TlbEntry[])[];
  cache: readonly (readonly CacheLine[])[];
  /** Derived: user state on each task's kernel stack while it is inside the kernel. */
  ptRegs: Readonly<Partial<Record<ProcId, PtRegs>>>;
  /** Current task per CPU (derived from process states). */
  tasks: readonly Task[];
  /**
   * Process whose page tables each CPU has loaded (derived). Kernel threads and the idle task have
   * no user address space, so Linux keeps the previous one loaded (lazy TLB) instead of a CR3 write.
   */
  mmOwner: readonly (ProcId | null)[];
  /** System-wide counts so far, like `perf stat -a`. */
  counters: Counters;
  /** Estimated duration of this step and elapsed time at its end, in nanoseconds. */
  stepNs: number;
  timeNs: number;
}

export interface ScenarioOptions<V extends string = string> {
  cores: Cores;
  variant: V;
}

/**
 * `ptRegs` gives the saved user state of processes that are already inside the kernel when the
 * scenario starts (sleeping in a system call, or preempted and waiting in a ready queue).
 */
export type InitialState = Pick<
  SystemState,
  'cores' | 'cpus' | 'procs' | 'labels' | 'cells' | 'regs' | 'code' | 'stack'
> &
  Partial<Pick<SystemState, 'queues' | 'pte' | 'frames' | 'tlb' | 'cache' | 'ptRegs'>>;

/** One step of a scenario script. Only the fields that change are given. */
export interface ScenarioEvent {
  narration: StringKey;
  /**
   * Order-of-magnitude duration of this step in nanoseconds (what the hardware and kernel spend,
   * or the time that passes while waiting). Used for the timeline; values are estimates.
   */
  ns: number;
  /** Events counted in this step beyond the derived ones (syscalls, mode and context switches). */
  counts?: Partial<Record<CounterId, number>>;
  /**
   * How many of the extra system calls in `counts.syscall` ran on a CPU other than the caller's
   * (e.g. a task blocking in `epoll_wait()` on another core during the step), by CPU index.
   */
  syscallsOn?: Readonly<Record<number, number>>;
  /**
   * The step's exceptions are raised by kernel code (e.g. a system call copying from a user page
   * that is not present yet), so they enter no kernel and cost no mode switch.
   */
  faultInKernel?: boolean;
  params?: Record<string, string | number>;
  lessons: readonly string[];
  message?: Message;
  /** Extra components to highlight besides those on the message's path. */
  active?: readonly CompId[];
  cpus?: Readonly<Record<number, Partial<CpuState>>>;
  procs?: Readonly<Partial<Record<ProcId, Partial<ProcState>>>>;
  labels?: Readonly<Partial<Record<CompId, StringKey>>>;
  /** `null` clears a cell. */
  cells?: Readonly<Partial<Record<CompId, Cell | null>>>;
  queues?: Readonly<Partial<Record<QueueId, readonly string[]>>>;
  /** Per-CPU register patches, code and call stack; unspecified CPUs keep theirs. */
  regs?: Readonly<Record<number, Partial<Regs>>>;
  code?: Readonly<Record<number, readonly CodeRef[]>>;
  stack?: Readonly<Record<number, readonly string[]>>;
  /**
   * Rewrite a task's saved user state (pt_regs) — e.g. execve's start_thread() points it at the new
   * image's entry and stack. `null` drops it. Applied after the automatic save/restore.
   */
  ptRegs?: Readonly<Partial<Record<ProcId, PtRegs | null>>>;
  /** Override the CPU this step is about (default: the CPU on the message path). */
  focus?: number;
  pte?: PteView | null;
  frames?: readonly Frame[];
  tlb?: Readonly<Record<number, readonly TlbEntry[]>>;
  cache?: Readonly<Record<number, readonly CacheLine[]>>;
}

export interface Scenario<V extends string = string> {
  id: string;
  title: StringKey;
  /** Variants in display order; the first is the default. */
  variants: readonly V[];
  variantLabel: (v: V) => StringKey;
  initial: (opts: ScenarioOptions<V>) => InitialState;
  /** Commands to observe the same thing on a real Linux machine. */
  observe: readonly { cmd: string; desc: StringKey }[];
  script: (opts: ScenarioOptions<V>) => readonly ScenarioEvent[];
}

export type SystemTrace = Trace<SystemState, StringKey>;

function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}

function merge<K extends string, V extends object>(
  base: Readonly<Partial<Record<K, V>>>,
  patch: Readonly<Partial<Record<K, Partial<V> | null>>> | undefined,
  replace: boolean,
): Readonly<Partial<Record<K, V>>> {
  if (!patch) return base;
  const next: Partial<Record<K, V>> = { ...base };
  for (const [k, v] of Object.entries(patch) as [K, Partial<V> | null][]) {
    if (v === null) delete next[k];
    else next[k] = (replace ? v : { ...next[k], ...v }) as V;
  }
  return next;
}

const ZERO: Counters = Object.fromEntries(COUNTERS.map((c) => [c, 0])) as Counters;
const PROCS: readonly ProcId[] = ['p1', 'p2', 'p3'];

function updatedCpu(ev: ScenarioEvent, cores: Cores): number | null {
  const touched = new Set<number>();
  for (const map of [ev.regs, ev.code, ev.cpus]) {
    if (!map) continue;
    for (const k of Object.keys(map)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < cores) touched.add(idx);
    }
  }
  return touched.size === 1 ? [...touched][0]! : null;
}

function deriveFocus(
  ev: ScenarioEvent,
  message: Message | null,
  procs: SystemState['procs'],
  cores: Cores,
  prevFocus: number,
): number {
  if (ev.focus !== undefined) return ev.focus;
  if (message) {
    for (let i = message.path.length - 1; i >= 0; i--) {
      const comp = message.path[i]!;
      if (comp.startsWith('cpu1')) return Math.min(1, cores - 1);
      if (comp.startsWith('cpu0')) return 0;
    }
    const first = message.path[0]!;
    if (isProc(first as Task)) return procs[first as ProcId].cpu;
    const last = message.path.at(-1)!;
    if (isProc(last as Task)) return procs[last as ProcId].cpu;
  }
  const sole = updatedCpu(ev, cores);
  if (sole !== null) return sole;
  return prevFocus < cores ? prevFocus : 0;
}

function taskOf(s: Pick<SystemState, 'cpus' | 'procs'>, cpu: number, prev: Task): Task {
  const proc = PROCS.find((p) => s.procs[p].status === 'running' && s.procs[p].cpu === cpu);
  if (proc) return proc;
  const { mode, running } = s.cpus[cpu]!;
  if (mode === 'idle') return 'idle';
  if (mode === 'off' || mode === 'firmware') return null;
  if (running === 'run.kworker') return 'kworker';
  return prev; // kernel code (a handler or the scheduler) runs on behalf of the current task
}

/** The idle task runs in kernel mode, so leaving it for user code is a mode switch too. */
const inKernel = (m: CpuMode) => m === 'kernel' || m === 'idle';

/**
 * User ↔ kernel mode switches on one CPU during a step. A step may hide whole round trips: a
 * system call or exception that starts and returns inside it, or a task switch that happened while
 * the CPU went from one process's user code to another's (the old task entered the kernel, the new
 * one returned from it). `entries` counts the system calls and exceptions raised on this CPU;
 * `switched` says the CPU left one task's user code and the next task returned to user mode.
 * When a step has both, the old task left through one of those entries (a blocking system call
 * such as `epoll_wait()`), so the switch itself adds no further crossing.
 */
function modeSwitches(a: CpuMode, b: CpuMode, entries: number, switched: boolean): number {
  const toUser = b === 'user' ? 1 : 0;
  if (a === 'user') {
    if (entries === 0) return inKernel(b) ? 1 : switched && b === 'user' ? 2 : 0;
    return 2 * entries - 1 + toUser;
  }
  if (inKernel(a)) return entries > 0 ? 2 * entries + toUser : toUser;
  return 0;
}

const KERNEL_PGD = '0x02a0a000 <swapper_pg_dir>';

/** CR3 as the hardware holds it: an explicit override, else the current task's page tables. */
export function cr3Of(state: SystemState, cpu: number): string {
  const override = state.regs[cpu]?.cr3;
  if (override) return override;
  const task = state.tasks[cpu];
  const mode = state.cpus[cpu]!.mode;
  if (isProc(task)) return `${state.procs[task].cr3} (${task.toUpperCase()})`;
  if (mode === 'off' || mode === 'firmware') return '—';
  // lazy TLB: a kernel thread or idle keeps the last process's page tables loaded. When that
  // process has exited, the idle task still holds a reference to its mm (the top-level table is
  // freed only when the CPU next runs a user task), and CR3 may well still point at it; we show
  // the kernel's tables, as after idle's leave_mm() before a deep C-state (Fix14 D7).
  const owner = state.mmOwner?.[cpu] ?? null;
  const mm = owner ? state.procs[owner] : undefined;
  if (owner && mm && mm.cr3 !== '—' && mm.status !== 'terminated' && mm.status !== 'absent')
    return `${mm.cr3} (${owner.toUpperCase()})`;
  return KERNEL_PGD;
}

/** Build the frozen baseline `SystemState` that precedes step 0 of a scenario. */
export function initialSystemState<V extends string>(
  scenario: Scenario<V>,
  opts: ScenarioOptions<V>,
): SystemState {
  const init = scenario.initial(opts);
  return freeze({
    queues: {},
    pte: null,
    frames: [],
    tlb: init.cpus.map(() => []),
    cache: init.cpus.map(() => []),
    ...init,
    ptRegs: init.ptRegs ?? {},
    message: null,
    trail: [],
    active: [],
    lessons: [],
    tasks: init.cpus.map((_, i) => taskOf(init, i, null)),
    mmOwner: init.cpus.map((_, i) => {
      const t = taskOf(init, i, null);
      return isProc(t) ? t : null;
    }),
    counters: ZERO,
    stepNs: 0,
    timeNs: 0,
    focus: 0,
  });
}

/**
 * Turn a scenario script into a trace. Pure and deterministic: each step's state is a new frozen
 * object that shares unchanged parts with the previous one. Tasks, syscalls, mode switches and
 * context switches are derived; other counters come from each event's `counts`.
 */
export function buildSystemTrace<V extends string>(
  scenario: Scenario<V>,
  opts: ScenarioOptions<V>,
): SystemTrace {
  let state: SystemState = initialSystemState(scenario, opts);
  const steps: Step<SystemState, StringKey>[] = [];
  for (const ev of scenario.script(opts)) {
    const prevMessage = state.message;
    const cpus = ev.cpus
      ? state.cpus.map((c, i) => (ev.cpus![i] ? { ...c, ...ev.cpus![i] } : c))
      : state.cpus;
    const procs = merge(state.procs, ev.procs, false) as SystemState['procs'];
    const message = ev.message ?? null;
    // Everything the message passes through takes part in the step (the bus is drawn as a line).
    const onPath = message ? message.path.filter((c) => c !== 'bus') : [];
    const tasks = cpus.map((_, i) => taskOf({ cpus, procs }, i, state.tasks[i] ?? null));
    const mmOwner = tasks.map((t, i) => (isProc(t) ? t : (state.mmOwner[i] ?? null)));

    // pt_regs: entering the kernel from user mode saves the user RIP/RSP/RFLAGS on the task's
    // kernel stack; returning to user mode (or the task exiting) pops them. A task that leaves the
    // CPU straight from user code (the switch happens inside the step) entered the kernel too.
    let ptRegs = state.ptRegs;
    cpus.forEach((c, i) => {
      const before = state.cpus[i]!.mode;
      const task = state.tasks[i];
      if (before === 'user' && isProc(task) && (c.mode !== 'user' || tasks[i] !== task)) {
        const r = state.regs[i]!;
        ptRegs = { ...ptRegs, [task]: { rip: r.rip, rsp: r.rsp, rflags: r.rflags } };
      }
      const now = tasks[i];
      if (c.mode === 'user' && isProc(now) && ptRegs[now]) {
        const next = { ...ptRegs };
        delete next[now];
        ptRegs = next;
      }
    });
    for (const id of PROCS) {
      if ((procs[id].status === 'absent' || procs[id].status === 'terminated') && ptRegs[id]) {
        const next = { ...ptRegs };
        delete next[id];
        ptRegs = next;
      }
    }
    if (ev.ptRegs) {
      const next = { ...ptRegs };
      for (const [id, r] of Object.entries(ev.ptRegs) as [ProcId, PtRegs | null][]) {
        if (r) next[id] = r;
        else delete next[id];
      }
      ptRegs = next;
    }

    const counters = { ...state.counters };
    for (const [k, n] of Object.entries(ev.counts ?? {}) as [CounterId, number][]) counters[k] += n;
    const caller = message?.path[0];
    const elsewhere = Object.values(ev.syscallsOn ?? {}).reduce((a, b) => a + b, 0);
    const syscalls =
      message && isProc(caller as Task) && message.path.includes('syscall')
        ? 1 + (ev.counts?.syscall ?? 0) - elsewhere
        : 0;
    counters.syscall += syscalls > 0 ? 1 : 0;
    const syscallCpu = syscalls > 0 ? procs[caller as ProcId].cpu : -1;
    const focus = deriveFocus(ev, message, procs, state.cores, state.focus);
    cpus.forEach((c, i) => {
      const before = state.tasks[i] ?? null;
      const entries =
        (i === syscallCpu ? syscalls : 0) +
        (ev.syscallsOn?.[i] ?? 0) +
        (i === focus && !ev.faultInKernel ? (ev.counts?.exception ?? 0) : 0);
      const switched = before !== tasks[i] && !(i === syscallCpu && caller === before);
      counters.modeSwitch += modeSwitches(state.cpus[i]!.mode, c.mode, entries, switched);
      if (before !== null && tasks[i] !== null && before !== tasks[i]) counters.contextSwitch += 1;
    });

    state = freeze({
      cores: state.cores,
      cpus,
      procs,
      labels: ev.labels ? { ...state.labels, ...ev.labels } : state.labels,
      cells: merge(state.cells, ev.cells, true),
      queues: ev.queues ? { ...state.queues, ...ev.queues } : state.queues,
      message,
      trail: prevMessage ? [...state.trail, prevMessage.path] : state.trail,
      active: [...new Set([...onPath, ...(ev.active ?? [])])],
      lessons: ev.lessons,
      tasks,
      mmOwner,
      counters,
      stepNs: ev.ns,
      timeNs: state.timeNs + ev.ns,
      regs: kernelArgsPlain(
        state.regs.map((r, i) => {
          const set = ev.regs?.[i];
          const merged = set ? { ...r, ...set } : r;
          return set?.rax === undefined ? staleSyscallNote(merged) : merged;
        }),
        cpus,
      ),
      code: ev.code ? state.code.map((c, i) => ev.code![i] ?? c) : state.code,
      stack: ev.stack ? state.stack.map((c, i) => ev.stack![i] ?? c) : state.stack,
      pte: ev.pte === undefined ? state.pte : ev.pte,
      frames: ev.frames ?? state.frames,
      tlb: ev.tlb ? state.tlb.map((x, i) => ev.tlb![i] ?? x) : state.tlb,
      cache: ev.cache ? state.cache.map((x, i) => ev.cache![i] ?? x) : state.cache,
      ptRegs,
      focus,
    });
    steps.push({ state, narration: { key: ev.narration, params: ev.params } });
  }
  return steps;
}

/**
 * “(SYS_read)” after RAX belongs to the step that puts the system-call number there. A later step
 * that leaves RAX alone keeps the value but not the note: deeper in the kernel the register is no
 * longer the system-call number (Fix17 #17, #26).
 */
function staleSyscallNote(r: Regs): Regs {
  const rax = r.rax.replace(/\s*\(SYS_\w+\)$/, '');
  return rax === r.rax ? r : { ...r, rax };
}

/**
 * Inside the kernel, RDI, RSI and RDX carry no notes such as “(buf)” or “(prev: P1)”: what they
 * hold there depends on each function's signature, and showing a user-mode note (or one function's
 * arguments in the middle of another) misleads. The owner decided (Fix10, U14 question 3) to show
 * the bare values in kernel and idle mode; user mode keeps its notes (system-call arguments).
 */
export function kernelArgsPlain(regs: readonly Regs[], cpus: readonly { mode: CpuMode }[]): Regs[] {
  const plain = (v: string) => v.replace(/\s*\([^()]*\)$/, '');
  return regs.map((r, i) => {
    const mode = cpus[i]?.mode;
    if (mode !== 'kernel' && mode !== 'idle') return r as Regs;
    const next = { ...r, rdi: plain(r.rdi), rsi: plain(r.rsi), rdx: plain(r.rdx) };
    return next.rdi === r.rdi && next.rsi === r.rsi && next.rdx === r.rdx ? (r as Regs) : next;
  });
}

/** Every lesson a trace refers to, in first-use order. */
export function lessonsInTrace(trace: SystemTrace): string[] {
  const seen = new Set<string>();
  for (const s of trace) for (const id of s.state.lessons) seen.add(id);
  return [...seen];
}

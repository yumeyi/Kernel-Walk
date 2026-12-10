import { KERNEL_FRAMES, vm } from './memory';
import { NOBODY } from './pcb';
import {
  IDLE_CODE,
  IDLE_REGS_1,
  IDLE_STACK,
  IF_OFF,
  IF_ON,
  LIBC,
  kstack,
  ksym,
  userSaved,
  usym,
} from './cpu';
import type { Frame, Scenario, ScenarioEvent, VmRegion } from '../engine';

export type LockVariant = 'futex' | 'spinlock';

const BIN = 0x5604c1000000n;
const LOCK_ADDR = '0x5604c1204040';
const lockLine = (spin: boolean) => (spin ? '0x2b104040 (spinlock s)' : '0x2b104040 (mutex m)');

/** Threads of one process share one address space: the same regions, page tables and files. */
const sharedVm = (spin: boolean): VmRegion[] => [
  vm('0x5604c1000000', '0x5604c1020000', 'r-x', '/app/workers'),
  vm('0x5604c1200000', '0x5604c1210000', 'rw-', spin ? '.bss (spinlock s)' : '.bss (mutex m)'),
  vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
  vm('0x7ff3c4a00000', '0x7ff3c5200000', 'rw-', '[stack of T2]'),
  vm('0x7ffd10100000', '0x7ffd10121000', 'rw-', '[stack] (T1, main thread)'),
];
const sharedPcb = (spin: boolean) => ({
  tgid: 6100,
  ppid: 2790,
  cr3: '0x18a10000',
  fds: ['0 → /dev/pts/0', '1 → /dev/pts/0', '2 → /dev/pts/0'],
  vm: sharedVm(spin),
});
/** The main thread's TID equals the process ID; the second thread gets the next free ID. */
const T1_PID = 6100;
const T2_PID = 6101;

const T1_CRIT = {
  rip: usym(BIN, 'worker_fn', 64),
  rsp: '0x7ffd10120e10',
  rax: '0x1',
  rdi: LOCK_ADDR,
  rsi: '0x1',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
const T1_UNLOCK = {
  rip: usym(LIBC, 'pthread_mutex_unlock', 16),
  rsp: '0x7ffd10120dd0',
  rax: '0x0',
  rdi: LOCK_ADDR,
  rsi: '0x1',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
const T2_SP = '0x7ff3c51ffe20';
/**
 * The spinlock variant uses the program's own spin_lock / spin_unlock (listing spinAsm), not
 * glibc's pthread_spin_*, which use a different encoding (1 = free) and spin with plain reads
 * (Fix13 L-lock-contention-01). Offsets follow spinAsm: mov eax, 1 (5 bytes), xchg (2),
 * test (2), jnz (2); the store in spin_unlock is 6 bytes.
 */
const SPIN_UNLOCK = {
  rip: usym(BIN, 'spin_unlock', 6),
  rsp: '0x7ffd10120dd0',
  rax: '0x0',
  rdi: LOCK_ADDR,
  rsi: '0x1',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
const T2_TRY = {
  rip: usym(LIBC, 'pthread_mutex_lock', 12),
  rsp: T2_SP,
  rax: '0x0',
  rdi: LOCK_ADDR,
  rsi: '0x1',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};

/** T1 was preempted (single core) or is running (dual core) inside its critical section. */
const T1_SAVED = userSaved(T1_CRIT.rip, T1_CRIT.rsp);
/** Where the futex() system calls return: inside glibc's lock-wait and unlock-wake helpers. */
const T2_WAIT_SAVED = userSaved(usym(LIBC, '__lll_lock_wait', 38), '0x7ff3c51ffdf8');
const T1_WAKE_SAVED = userSaved(usym(LIBC, '__lll_lock_wake', 30), '0x7ffd10120db8');

/** T1 inside futex(FUTEX_WAKE, 1), called because the unlock's exchange returned 2. */
const WAKE_REGS = {
  ...T1_UNLOCK,
  rip: ksym('futex_wake', 96),
  rsp: kstack(T1_PID, 2),
  rax: '0xca (SYS_futex)',
  rsi: '0x81 (FUTEX_WAKE_PRIVATE)',
  rdx: '0x1 (wake one waiter)',
};
/** T1 has entered the kernel but not woken anyone yet: do_futex() is choosing the FUTEX_WAKE branch. */
const WAKE_CODE = [
  { listing: 'mutexAppC' as const, marks: ['unlock'] },
  { listing: 'mutexAsm' as const, marks: ['unlock', 'wake'] },
  { listing: 'futexKernel' as const, marks: ['wakeop'] },
];
/** The wake-up itself, inside the system call that `call futex_wake` made. */
const WOKEN_CODE = [
  { listing: 'mutexAsm' as const, marks: ['wake'] },
  { listing: 'futexKernel' as const, marks: ['wake'] },
];
const WAKE_STACK = [
  'futex_wake',
  'do_futex',
  '__x64_sys_futex',
  'do_syscall_64',
  'entry_SYSCALL_64',
];

const T1_CODE = [{ listing: 'mutexAppC' as const, marks: ['crit'] }];
const lockCode = (spin: boolean) =>
  spin
    ? [
        { listing: 'spinAppC' as const, marks: ['lock'] },
        { listing: 'spinAsm' as const, marks: ['xchg'] },
      ]
    : [
        { listing: 'mutexAppC' as const, marks: ['lock'] },
        { listing: 'mutexAsm' as const, marks: ['cas'] },
      ];
const T2_SPIN_CODE = [{ listing: 'spinAsm' as const, marks: ['xchg', 'test', 'spin'] }];

const framesFor = (spin: boolean): Frame[] => [
  KERNEL_FRAMES,
  { pfn: '0x18a10', use: 'frame.pt', params: { p: 'T1/T2 (shared)' }, tone: 'muted' },
  {
    pfn: '0x2b104',
    use: 'frame.anon',
    params: { p: 'workers', what: spin ? '.bss (spinlock s)' : '.bss (mutex m)' },
    tone: 'accent',
  },
];

export const lockContention: Scenario<LockVariant> = {
  id: 'lock-contention',
  title: 'scenario.lock-contention',
  variants: ['futex', 'spinlock'],
  variantLabel: (v) => (v === 'futex' ? 'variant.futex' : 'variant.spinlock'),
  observe: [
    { cmd: 'strace -f -e trace=futex ./workers', desc: 'lc.obs.0' },
    { cmd: 'perf stat -e cache-misses,context-switches ./workers', desc: 'lc.obs.1' },
    { cmd: 'pidstat -w 1', desc: 'lc.obs.2' },
    { cmd: 'perf trace -s ./workers', desc: 'lc.obs.3' },
  ],
  initial: ({ cores, variant }) => {
    const spin = variant === 'spinlock';
    const line = lockLine(spin);
    const shared = sharedPcb(spin);
    return {
      cores,
      cpus:
        cores === 1
          ? [{ mode: 'user', running: 'run.p2' }]
          : [
              { mode: 'user', running: 'run.p1' },
              { mode: 'user', running: 'run.p2' },
            ],
      procs: {
        p1:
          cores === 1
            ? { status: 'ready', cpu: 0, label: 'lc.prog.w1', pid: T1_PID, ...shared }
            : { status: 'running', cpu: 0, label: 'lc.prog.w1', pid: T1_PID, ...shared },
        p2:
          cores === 1
            ? { status: 'running', cpu: 0, label: 'lc.prog.w2', pid: T2_PID, ...shared }
            : { status: 'running', cpu: 1, label: 'lc.prog.w2', pid: T2_PID, ...shared },
        p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
      },
      // a spinlock never sleeps in the kernel: only the futex variant has a wait queue to show
      labels: spin
        ? { 'ram.buf': 'lc.ram.lock' }
        : { pcache: 'lc.lbl.futex', 'ram.buf': 'lc.ram.lock' },
      cells: {
        'ram.buf': { text: 'lc.cell.locked', tone: 'warn' },
      },
      ptRegs: cores === 1 ? { p1: T1_SAVED } : undefined,
      regs: (() => {
        // About to run xchg: EAX already holds the 1 that mov put there.
        const t2 = spin ? { ...T2_TRY, rip: usym(BIN, 'spin_lock', 5), rax: '0x1' } : T2_TRY;
        return cores === 1 ? [t2] : [T1_CRIT, t2];
      })(),
      code:
        cores === 1
          ? [lockCode(spin)]
          : [spin ? [{ listing: 'spinAppC', marks: ['crit'] }] : T1_CODE, lockCode(spin)],
      stack: (() => {
        const t2 = [
          spin ? 'spin_lock' : 'pthread_mutex_lock',
          'worker_fn',
          'start_thread',
          'clone3',
        ];
        return cores === 1 ? [t2] : [['worker_fn', 'main'], t2];
      })(),
      cache:
        cores === 1
          ? [[{ addr: line, state: 'M', what: 'lock = 1 (from T1)' }]]
          : [[{ addr: line, state: 'M', what: 'lock = 1' }], []],
      frames: framesFor(spin),
    };
  },
  script: ({ cores, variant }) => {
    const two = cores === 2;
    const line = lockLine(variant === 'spinlock');
    const ev: ScenarioEvent[] = [];

    ev.push({
      narration: two ? 'lc.start.2' : 'lc.start.1',
      ns: 0,
      lessons: two
        ? ['thread-concept', 'multiprocessor-architecture']
        : ['thread-concept', 'race-condition'],
      active: two ? ['p1', 'p2', 'cpu0', 'cpu1'] : ['p2', 'cpu0'],
    });

    if (variant === 'futex') {
      ev.push({
        narration: two ? 'lc.cas.2' : 'lc.cas.1',
        ns: two ? 45 : 3,
        counts: two ? { cacheMiss: 1 } : undefined,
        lessons: two
          ? ['atomic-instructions', 'memory-barriers', 'multiprocessor-architecture']
          : ['atomic-instructions', 'memory-barriers'],
        message: two
          ? {
              path: ['cpu0.cache', 'bus', 'cpu1.cache'],
              label: 'read for ownership: lock = 1',
              kind: 'data',
            }
          : {
              path: ['cpu0', 'cpu0.cache'],
              label: 'LOCK CMPXCHG 0 → 1 (fail)',
              kind: 'data',
            },
        // A locked read-modify-write needs the line exclusively, even when the CAS fails.
        cache: two
          ? {
              0: [{ addr: line, state: 'I', what: 'invalidated' }],
              1: [{ addr: line, state: 'M', what: 'lock = 1 (CAS failed)' }],
            }
          : { 0: [{ addr: line, state: 'M', what: 'lock = 1 (CAS failed)' }] },
        regs: {
          [two ? 1 : 0]: {
            rip: usym(LIBC, 'pthread_mutex_lock', 22),
            rax: '0x1 (old lock value: CAS failed)',
          },
        },
        code: two
          ? { 1: [{ listing: 'mutexAsm', marks: ['cas', 'slow'] }] }
          : { 0: [{ listing: 'mutexAsm', marks: ['cas', 'slow'] }] },
        active: ['ram.buf'],
      });

      const sleepCpu = two ? 1 : 0;
      ev.push({
        narration: 'lc.futex.trap',
        ns: 120,
        lessons: ['system-call-path', 'dual-mode', 'kernel-synchronization'],
        message: { path: ['p2', 'syscall'], label: 'futex(FUTEX_WAIT, 2)', kind: 'control' },
        cpus: { [sleepCpu]: { mode: 'kernel', running: 'run.p2k' } },
        ptRegs: { p2: T2_WAIT_SAVED },
        regs: {
          [sleepCpu]: {
            rip: ksym('futex_wait_queue', 24),
            rsp: kstack(T2_PID, 2),
            rax: '0xca (SYS_futex)',
            rdi: LOCK_ADDR,
            rsi: '0x80 (FUTEX_WAIT_PRIVATE)',
            rdx: '0x2 (sleep only if lock == 2)',
            rflags: IF_ON,
          },
        },
        code: {
          [sleepCpu]: [
            { listing: 'mutexAsm', marks: ['mark', 'wait'] },
            { listing: 'futexKernel', marks: ['wait', 'queue', 'enqueue'] },
          ],
        },
        stack: {
          [sleepCpu]: [
            'futex_wait_queue',
            'futex_wait',
            'do_futex',
            '__x64_sys_futex',
            'do_syscall_64',
            'entry_SYSCALL_64',
          ],
        },
        cache: two
          ? { 1: [{ addr: line, state: 'M', what: 'lock = 2 (waiters)' }] }
          : { 0: [{ addr: line, state: 'M', what: 'lock = 2 (waiters)' }] },
        cells: { 'ram.buf': { text: 'lc.cell.waiters', tone: 'warn' } },
        active: [two ? 'cpu1' : 'cpu0'],
      });

      ev.push({
        narration: 'lc.futex.sleep',
        ns: 600,
        lessons: ['mutex-spinlock', 'process-states', 'scheduling-queues'],
        message: { path: ['pcache', 'sched'], label: 'schedule()', kind: 'control' },
        procs: { p2: { status: 'waiting', waitOn: 'lc.wait.mutex' } },
        cpus: { [sleepCpu]: { running: 'run.sched' } },
        regs: { [sleepCpu]: { rip: ksym('__schedule', 180), rflags: IF_OFF } },
        code: { [sleepCpu]: [{ listing: 'futexKernel', marks: ['sleep'] }] },
        stack: {
          [sleepCpu]: ['__schedule', 'schedule', 'futex_wait_queue', 'futex_wait', 'do_futex'],
        },
        active: ['p2'],
      });

      if (two) {
        ev.push({
          narration: 'lc.futex.run1.2',
          ns: 200,
          lessons: ['mutex-spinlock', 'memory-barriers', 'kernel-synchronization'],
          message: { path: ['p1', 'syscall'], label: 'futex(FUTEX_WAKE, 1)', kind: 'control' },
          counts: { cacheMiss: 1 },
          cpus: {
            0: { mode: 'kernel', running: 'run.p1k' },
            1: { mode: 'idle', running: 'run.idle' },
          },
          ptRegs: { p1: T1_WAKE_SAVED },
          regs: {
            0: WAKE_REGS,
            1: IDLE_REGS_1,
          },
          code: {
            0: WAKE_CODE,
            1: IDLE_CODE,
          },
          stack: {
            0: WAKE_STACK,
            1: IDLE_STACK,
          },
          cells: { 'ram.buf': { text: 'lc.cell.unlocked', tone: 'ok' } },
          cache: {
            0: [{ addr: line, state: 'M', what: 'lock = 0 (old value 2)' }],
            1: [{ addr: line, state: 'I', what: 'invalidated' }],
          },
        });
      } else {
        ev.push({
          narration: 'lc.futex.run1.1',
          ns: 1_800,
          lessons: ['context-switch', 'memory-barriers', 'kernel-synchronization'],
          message: { path: ['p1', 'syscall'], label: 'futex(FUTEX_WAKE, 1)', kind: 'control' },
          procs: { p1: { status: 'running' } },
          cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
          ptRegs: { p1: T1_WAKE_SAVED },
          regs: { 0: WAKE_REGS },
          code: { 0: WAKE_CODE },
          stack: { 0: WAKE_STACK },
          cells: { 'ram.buf': { text: 'lc.cell.unlocked', tone: 'ok' } },
          cache: { 0: [{ addr: line, state: 'M', what: 'lock = 0 (old value 2)' }] },
        });
      }

      ev.push({
        narration: two ? 'lc.futex.wake.2' : 'lc.futex.wake.1',
        // T2 waits on the halted CPU 1: waking it takes an inter-processor interrupt (Fix10 U14)
        counts: two ? { interrupt: 1 } : undefined,
        ns: 400,
        lessons: ['scheduling-queues', 'kernel-synchronization'],
        message: { path: ['syscall', 'pcache', 'sched'], label: 'wake_up_q(T2)', kind: 'control' },
        code: { 0: WOKEN_CODE },
        procs: { p2: { status: 'ready', waitOn: undefined } },
        active: ['p2'],
      });

      ev.push({
        // on one core T2 only runs because the scheduler preempts T1
        narration: two ? 'lc.futex.acq' : 'lc.futex.acq.1',
        ns: 1_200,
        lessons: ['context-switch', 'atomic-instructions'],
        message: two
          ? { path: ['sched', 'cpu1'], label: 'switch_to(T2)', kind: 'control' }
          : { path: ['sched', 'cpu0'], label: 'switch_to(T2)', kind: 'control' },
        procs: two
          ? { p2: { status: 'running' } }
          : { p1: { status: 'ready' }, p2: { status: 'running' } },
        cpus: two
          ? {
              0: { mode: 'user', running: 'run.p1' },
              1: { mode: 'user', running: 'run.p2' },
            }
          : { 0: { mode: 'user', running: 'run.p2' } },
        counts: two ? { cacheMiss: 1 } : undefined,
        regs: two
          ? {
              // back in worker_fn: its own frame again, as in T1_CRIT
              0: { ...T1_CRIT, rip: usym(BIN, 'worker_fn', 110), rax: '0x0' },
              1: { ...T2_TRY, rip: usym(BIN, 'worker_fn', 64), rax: '0x0' },
            }
          : { 0: { ...T2_TRY, rip: usym(BIN, 'worker_fn', 64), rax: '0x0' } },
        code: two
          ? {
              0: [{ listing: 'mutexAppC', marks: ['unlock'] }],
              1: [
                { listing: 'mutexAsm', marks: ['retry'] },
                { listing: 'mutexAppC', marks: ['crit'] },
              ],
            }
          : {
              0: [
                { listing: 'mutexAsm', marks: ['retry'] },
                { listing: 'mutexAppC', marks: ['crit'] },
              ],
            },
        stack: two
          ? { 0: ['worker_fn', 'main'], 1: ['worker_fn', 'start_thread', 'clone3'] }
          : { 0: ['worker_fn', 'start_thread', 'clone3'] },
        cells: { 'ram.buf': { text: 'lc.cell.held2', tone: 'ok' } },
        cache: two
          ? {
              0: [{ addr: line, state: 'I', what: 'invalidated' }],
              1: [{ addr: line, state: 'M', what: 'lock = 2 (T2)' }],
            }
          : { 0: [{ addr: line, state: 'M', what: 'lock = 2 (T2)' }] },
      });
    } else {
      ev.push({
        narration: two ? 'lc.spin.fail.2' : 'lc.spin.fail.1',
        ns: two ? 200 : 4_000_000,
        counts: two ? { cacheMiss: 1 } : { interrupt: 1 },
        lessons: ['mutex-spinlock', 'atomic-instructions'],
        message: two
          ? {
              path: ['cpu0.cache', 'bus', 'cpu1.cache'],
              label: 'read for ownership: lock = 1',
              kind: 'data',
            }
          : {
              path: ['cpu0.timer', 'cpu0'],
              label: 'quantum expired while spinning',
              kind: 'interrupt',
            },
        regs: {
          [two ? 1 : 0]: {
            rip: usym(BIN, 'spin_lock', 9),
            rax: '0x1 (lock still held)',
          },
        },
        code: two ? { 1: T2_SPIN_CODE } : { 0: T2_SPIN_CODE },
        cache: two
          ? {
              0: [{ addr: line, state: 'I', what: 'invalidated' }],
              1: [{ addr: line, state: 'M', what: 'lock = 1 (spinning)' }],
            }
          : { 0: [{ addr: line, state: 'M', what: 'lock = 1 (spinning)' }] },
        active: ['ram.buf'],
      });

      if (two) {
        ev.push({
          narration: 'lc.spin.unlock.2',
          ns: 50,
          lessons: ['memory-barriers', 'multiprocessor-architecture'],
          message: {
            path: ['cpu1.cache', 'bus', 'cpu0.cache'],
            label: 'read for ownership, then store lock = 0',
            kind: 'data',
          },
          counts: { cacheMiss: 1 },
          regs: { 0: SPIN_UNLOCK },
          code: {
            0: [
              { listing: 'spinAppC', marks: ['unlock'] },
              { listing: 'spinAsm', marks: ['release'] },
            ],
          },
          stack: { 0: ['spin_unlock', 'worker_fn', 'main'] },
          cells: { 'ram.buf': { text: 'lc.cell.unlocked', tone: 'ok' } },
          cache: {
            0: [{ addr: line, state: 'M', what: 'lock = 0' }],
            1: [{ addr: line, state: 'I', what: 'invalidated' }],
          },
        });
      } else {
        ev.push({
          narration: 'lc.spin.unlock.1',
          ns: 1_500,
          lessons: ['context-switch', 'timer-protection', 'mutex-spinlock'],
          message: { path: ['sched', 'p1'], label: 'switch to T1 → unlock', kind: 'control' },
          procs: { p1: { status: 'running' }, p2: { status: 'ready' } },
          cpus: { 0: { mode: 'user', running: 'run.p1' } },
          regs: { 0: SPIN_UNLOCK },
          code: {
            0: [
              { listing: 'spinAppC', marks: ['unlock'] },
              { listing: 'spinAsm', marks: ['release'] },
            ],
          },
          stack: { 0: ['spin_unlock', 'worker_fn', 'main'] },
          cells: { 'ram.buf': { text: 'lc.cell.unlocked', tone: 'ok' } },
          cache: { 0: [{ addr: line, state: 'M', what: 'lock = 0' }] },
        });
      }

      ev.push({
        narration: two ? 'lc.spin.win' : 'lc.spin.win.1',
        // One core: T1 keeps the CPU until the next tick before T2 gets to retry. Two cores: one
        // more cross-core transfer of the line, as in lc.cas.2 and lc.spin.fail.2.
        ns: two ? 45 : 4_000_000,
        counts: two ? { cacheMiss: 1 } : { interrupt: 1 },
        lessons: ['mutex-spinlock', 'atomic-instructions'],
        message: two
          ? {
              path: ['cpu0.cache', 'bus', 'cpu1.cache'],
              label: 'LOCK XCHG 0 → 1 (acquired)',
              kind: 'data',
            }
          : {
              path: ['cpu0.timer', 'cpu0'],
              label: 'tick → switch_to(T2): XCHG 0 → 1',
              kind: 'interrupt',
            },
        procs: two
          ? { p2: { status: 'running' } }
          : { p1: { status: 'ready' }, p2: { status: 'running' } },
        cpus: two
          ? { 1: { mode: 'user', running: 'run.p2' } }
          : { 0: { mode: 'user', running: 'run.p2' } },
        regs: two
          ? { 1: { ...T2_TRY, rip: usym(BIN, 'worker_fn', 64), rax: '0x0' } }
          : { 0: { ...T2_TRY, rip: usym(BIN, 'worker_fn', 64), rax: '0x0' } },
        code: two
          ? { 1: [{ listing: 'spinAppC', marks: ['crit'] }] }
          : { 0: [{ listing: 'spinAppC', marks: ['crit'] }] },
        stack: two
          ? { 1: ['worker_fn', 'start_thread', 'clone3'] }
          : { 0: ['worker_fn', 'start_thread', 'clone3'] },
        cells: { 'ram.buf': { text: 'lc.cell.locked2', tone: 'ok' } },
        cache: two
          ? {
              0: [{ addr: line, state: 'I', what: 'invalidated' }],
              1: [{ addr: line, state: 'M', what: 'lock = 1 (T2)' }],
            }
          : { 0: [{ addr: line, state: 'M', what: 'lock = 1 (T2)' }] },
      });
    }

    ev.push({
      narration: 'lc.done',
      ns: 0,
      lessons: ['mutex-spinlock'],
      active: ['p2', 'ram.buf'],
    });
    return ev;
  },
};

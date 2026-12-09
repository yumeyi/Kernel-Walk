import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/**
 * Typical strace lines for glibc 2.35 on x86-64 Linux. They are representative, not exhaustive:
 * the exact calls depend on glibc version, buffering and what happened earlier in the program.
 * glibc 2.33–2.38 implement fstat() with newfstatat(fd, "", …, AT_EMPTY_PATH); 2.39 calls fstat again.
 */
export interface Func {
  id: string;
  /** Source line shown to the learner. */
  call: string;
  /** Code mark in code.ts. */
  mark: string;
  /** strace-style lines, in order. */
  syscalls: string[];
  /** Rough user-space cost of everything else this call does, in ns. */
  userNs: number;
}

export const FUNCS: Func[] = [
  {
    id: 'printf-tty',
    call: 'printf("hello\\n");   /* first printf, stdout is a terminal */',
    mark: 'printf',
    syscalls: [
      'newfstatat(1, "", {st_mode=S_IFCHR|0620, ...}, AT_EMPTY_PATH) = 0',
      'write(1, "hello\\n", 6) = 6',
    ],
    userNs: 150,
  },
  {
    id: 'printf-tty-later',
    call: 'printf("hello\\n");   /* a later printf, terminal */',
    mark: 'printf',
    syscalls: ['write(1, "hello\\n", 6) = 6'],
    userNs: 120,
  },
  {
    id: 'printf-file',
    call: 'printf("hello\\n");   /* first printf, stdout redirected to a file */',
    mark: 'printf',
    syscalls: ['newfstatat(1, "", {st_mode=S_IFREG|0644, ...}, AT_EMPTY_PATH) = 0'],
    userNs: 80,
  },
  {
    id: 'flush',
    call: 'fflush(stdout);   /* stdout redirected to a file, after three printf("hello\\n") */',
    mark: 'flush',
    syscalls: ['write(1, "hello\\nhello\\nhello\\n", 18) = 18'],
    userNs: 40,
  },
  {
    id: 'malloc-first',
    call: 'p = malloc(100);   /* the first allocation, before any stdio use */',
    mark: 'malloc-small',
    syscalls: ['brk(NULL) = 0x55d0c8a1f000', 'brk(0x55d0c8a40000) = 0x55d0c8a40000'],
    userNs: 120,
  },
  {
    id: 'malloc-small',
    call: 'p = malloc(100);   /* a later small allocation */',
    mark: 'malloc-small',
    syscalls: [],
    userNs: 25,
  },
  {
    id: 'malloc-large',
    call: 'p = malloc(1 << 20);   /* 1 MiB */',
    mark: 'malloc-large',
    syscalls: [
      'mmap(NULL, 1052672, PROT_READ|PROT_WRITE, MAP_PRIVATE|MAP_ANONYMOUS, -1, 0) = 0x7f3a2c800000',
    ],
    userNs: 200,
  },
  {
    id: 'free-large',
    call: 'free(p);   /* the 1 MiB block */',
    mark: 'free-large',
    syscalls: ['munmap(0x7f3a2c800000, 1052672) = 0'],
    userNs: 100,
  },
  {
    id: 'free-small',
    call: 'free(p);   /* a small block */',
    mark: 'free-small',
    syscalls: [],
    userNs: 20,
  },
  { id: 'abs', call: 'n = abs(-5);', mark: 'abs', syscalls: [], userNs: 1 },
  { id: 'time', call: 't = time(NULL);', mark: 'time', syscalls: [], userNs: 20 },
  {
    id: 'getpid',
    call: 'pid = getpid();',
    mark: 'getpid',
    syscalls: ['getpid() = 4242'],
    userNs: 5,
  },
  {
    id: 'fopen',
    call: 'f = fopen("data.txt", "r");',
    mark: 'fopen',
    syscalls: ['openat(AT_FDCWD, "data.txt", O_RDONLY) = 3'],
    userNs: 600,
  },
  {
    id: 'fread',
    call: 'fread(buf, 1, 10, f);   /* first read from f */',
    mark: 'fread',
    syscalls: [
      'newfstatat(3, "", {st_mode=S_IFREG|0644, st_size=120, ...}, AT_EMPTY_PATH) = 0',
      'read(3, "…", 4096) = 120',
    ],
    userNs: 150,
  },
  { id: 'fclose', call: 'fclose(f);', mark: 'fclose', syscalls: ['close(3) = 0'], userNs: 100 },
  {
    id: 'sleep',
    call: 'sleep(1);',
    mark: 'sleep',
    syscalls: ['clock_nanosleep(CLOCK_REALTIME, 0, {tv_sec=1, tv_nsec=0}, 0x7ffd…) = 0'],
    userNs: 20,
  },
];

export const SYSCALL_NS = 200; // order of magnitude for one entry/exit, including a trivial handler

export interface State {
  func: string;
  /** strace lines shown so far. */
  shown: string[];
  total: number;
  phase: 'call' | 'libc' | 'syscalls' | 'done';
  /** Estimated time: user-space work + system calls. */
  ns: number;
}

export function funcById(id: string): Func {
  return FUNCS.find((f) => f.id === id) ?? FUNCS[0]!;
}

export const cost = (f: Func) => f.userNs + f.syscalls.length * SYSCALL_NS;

export function simulate(id: string): Trace<State, StringKey> {
  const f = funcById(id);
  const steps: Step<State, StringKey>[] = [];
  let s: State = { func: f.id, shown: [], total: f.syscalls.length, phase: 'call', ns: 0 };
  const push = (
    key: StringKey,
    marks: string[],
    patch: Partial<State>,
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };
  push('step.call', [f.mark], { phase: 'call' }, { fn: f.id });
  push(`fn.${f.id}.libc` as StringKey, [f.mark], { phase: 'libc', ns: f.userNs });
  f.syscalls.forEach((line, i) => {
    push(
      'step.syscall',
      [f.mark],
      { phase: 'syscalls', shown: [...s.shown, line], ns: s.ns + SYSCALL_NS },
      { line, n: i + 1, of: f.syscalls.length },
    );
  });
  if (f.syscalls.length === 0) push('step.none', [f.mark], { phase: 'done' });
  push(
    `fn.${f.id}.note` as StringKey,
    [f.mark],
    { phase: 'done' },
    { count: f.syscalls.length, ns: s.ns },
  );
  return steps;
}

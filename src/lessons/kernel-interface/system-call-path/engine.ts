import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['ok', 'error'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Layer = 'app' | 'libc' | 'wrapper' | 'cpu' | 'entry' | 'table' | 'handler';
export const LAYERS: Layer[] = ['app', 'libc', 'wrapper', 'cpu', 'entry', 'table', 'handler'];
export type Reg = 'rax' | 'rdi' | 'rsi' | 'rdx' | 'rcx' | 'r11';
export const REGS: Reg[] = ['rax', 'rdi', 'rsi', 'rdx', 'rcx', 'r11'];
export type Phase = 'user' | 'trap' | 'kernel' | 'return';
export const PHASES: Phase[] = ['user', 'trap', 'kernel', 'return'];

export interface State {
  phase: Phase;
  layer: Layer;
  kernel: boolean;
  regs: Partial<Record<Reg, string>>;
  /** errno as seen by the program (set by libc only on failure). */
  errno: number | null;
  /** Value printf/write returns to the application. */
  result: string | null;
}

const NR_WRITE = 1;
export const SYSCALL_NUMBERS = [
  { nr: 0, name: 'read' },
  { nr: 1, name: 'write' },
  { nr: 2, name: 'open' },
  { nr: 3, name: 'close' },
  { nr: 39, name: 'getpid' },
  { nr: 57, name: 'fork' },
  { nr: 59, name: 'execve' },
] as const;

interface Scripted {
  key: StringKey;
  mark: string | string[];
  phase: Phase;
  layer: Layer;
  kernel: boolean;
  regs?: State['regs'];
  errno?: number | null;
  result?: string | null;
}

function script(s: ScenarioId): Scripted[] {
  const fd = s === 'ok' ? '1' : '99';
  const base = { rax: String(NR_WRITE), rdi: fd, rsi: '&buf', rdx: '3' };
  // From the syscall instruction on, rcx and r11 hold the user RIP and RFLAGS; the kernel preserves
  // every other register except rax, which carries the result back.
  const kregs = { ...base, rcx: 'user RIP', r11: 'RFLAGS' };
  // printf() always writes to stdout (fd 1); the bad descriptor comes from a direct write() call.
  const start: Scripted[] =
    s === 'ok'
      ? [
          {
            key: 'step.printf',
            mark: ['main-ok', 'printf'],
            phase: 'user',
            layer: 'app',
            kernel: false,
          },
          { key: 'step.libc', mark: 'libc', phase: 'user', layer: 'libc', kernel: false },
        ]
      : [{ key: 'err.call', mark: 'main-err', phase: 'user', layer: 'app', kernel: false }];
  const common: Scripted[] = [
    ...start,
    { key: 'step.wrapper', mark: 'wrapper', phase: 'user', layer: 'wrapper', kernel: false },
    { key: 'step.regs', mark: 'regs', phase: 'user', layer: 'wrapper', kernel: false, regs: base },
    {
      key: 'step.syscall',
      mark: 'syscall',
      phase: 'trap',
      layer: 'cpu',
      kernel: false,
      regs: base,
    },
    {
      key: 'step.enter',
      mark: 'enter',
      phase: 'trap',
      layer: 'cpu',
      kernel: true,
      regs: kregs,
    },
    {
      key: 'step.entry',
      mark: 'entry',
      phase: 'kernel',
      layer: 'entry',
      kernel: true,
      regs: kregs,
    },
    {
      key: 'step.table',
      mark: 'table',
      phase: 'kernel',
      layer: 'table',
      kernel: true,
      regs: kregs,
    },
  ];
  if (s === 'ok') {
    return [
      ...common,
      {
        key: 'ok.handler',
        mark: 'handler',
        phase: 'kernel',
        layer: 'handler',
        kernel: true,
        regs: kregs,
      },
      {
        key: 'ok.ret',
        mark: 'k-ret-ok',
        phase: 'return',
        layer: 'handler',
        kernel: true,
        regs: { ...kregs, rax: '3' },
      },
      {
        key: 'step.sysret',
        mark: 'sysret',
        phase: 'return',
        layer: 'cpu',
        // still ring 0 while sysret runs (as in dual-mode); the next step is in user mode
        kernel: true,
        regs: { ...kregs, rax: '3' },
      },
      {
        key: 'ok.wrapper',
        mark: 'wrapper-ok',
        phase: 'return',
        layer: 'wrapper',
        kernel: false,
        result: '3',
      },
      {
        key: 'ok.done',
        mark: 'main-ok',
        phase: 'return',
        layer: 'app',
        kernel: false,
        result: '3',
      },
    ];
  }
  return [
    ...common,
    {
      key: 'err.handler',
      mark: 'handler',
      phase: 'kernel',
      layer: 'handler',
      kernel: true,
      regs: kregs,
    },
    {
      key: 'err.ret',
      mark: 'k-ret-err',
      phase: 'return',
      layer: 'handler',
      kernel: true,
      regs: { ...kregs, rax: '-9' },
    },
    {
      key: 'step.sysret',
      mark: 'sysret',
      phase: 'return',
      layer: 'cpu',
      kernel: true,
      regs: { ...kregs, rax: '-9' },
    },
    {
      key: 'err.wrapper',
      mark: 'errno',
      phase: 'return',
      layer: 'wrapper',
      kernel: false,
      errno: 9,
      result: '-1',
    },
    {
      key: 'err.done',
      mark: 'main-err',
      phase: 'return',
      layer: 'app',
      kernel: false,
      errno: 9,
      result: '-1',
    },
  ];
}

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const first: State = {
    phase: 'user',
    layer: 'app',
    kernel: false,
    regs: {},
    errno: null,
    result: null,
  };
  const steps: Step<State, StringKey>[] = [
    { state: first, narration: { key: `init.${scenario}` as StringKey }, marks: ['init'] },
  ];
  let prev = first;
  for (const sc of script(scenario)) {
    const state: State = {
      phase: sc.phase,
      layer: sc.layer,
      kernel: sc.kernel,
      // registers keep their values until a step changes them
      regs: sc.regs ?? prev.regs,
      errno: sc.errno === undefined ? prev.errno : sc.errno,
      result: sc.result === undefined ? prev.result : sc.result,
    };
    steps.push({ state, narration: { key: sc.key }, marks: [sc.mark].flat() });
    prev = state;
  }
  return steps;
}

/** Linux/x86-64 returns -errno in rax for failures in the range -4095…-1; libc turns that into -1 + errno. */
export function libcResult(rax: number): { value: number; errno: number | null } {
  if (Number.isInteger(rax) && rax >= -4095 && rax <= -1) return { value: -1, errno: -rax };
  return { value: rax, errno: null };
}

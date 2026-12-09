import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['normal', 'missing', 'busy'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'user' | 'load' | 'link' | 'run' | 'unload';
export const PHASES: Phase[] = ['user', 'load', 'link', 'run', 'unload'];

export interface State {
  phase: Phase;
  /** The module’s code and data are in kernel memory. */
  loaded: boolean;
  /** Symbols resolved against the kernel’s export table so far. */
  resolved: string[];
  /** The module registered its operations (a character device). */
  registered: boolean;
  /** Users of the module: open file descriptors on its device. */
  refcount: number;
  /** Lines in the kernel log (dmesg). */
  log: string[];
  /** The command the user typed, and its result. */
  shell: { cmd: string; result: string } | null;
  /** Kernel memory used by the module in KiB. */
  memoryKb: number;
}

interface Scripted {
  key: StringKey;
  mark: string | string[];
  patch: Partial<State>;
}

/** The undefined symbols of hello.ko as the linker sees them: `pr_info` expands to `_printk`
 *  (Linux 5.15+), and `register_chrdev`/`unregister_chrdev` are inline wrappers. */
const KERNEL_SYMBOLS = [
  '_printk',
  '__register_chrdev',
  '__unregister_chrdev',
  'simple_read_from_buffer',
];

const base = (): State => ({
  phase: 'user',
  loaded: false,
  resolved: [],
  registered: false,
  refcount: 0,
  log: [],
  shell: null,
  memoryKb: 0,
});

const LOAD: Scripted[] = [
  {
    key: 'step.insmod',
    mark: 'insmod',
    patch: { phase: 'user', shell: { cmd: 'sudo insmod hello.ko', result: '' } },
  },
  { key: 'step.syscall', mark: 'insmod', patch: { phase: 'load' } },
  // Linux checks the module (in a temporary copy) before laying it out in its final memory.
  { key: 'step.checks', mark: 'check', patch: { phase: 'load' } },
  { key: 'step.alloc', mark: 'load', patch: { phase: 'load', loaded: true, memoryKb: 16 } },
];

const SCRIPTS: Record<ScenarioId, Scripted[]> = {
  normal: [
    ...LOAD,
    { key: 'step.resolve1', mark: 'link', patch: { phase: 'link', resolved: ['_printk'] } },
    {
      key: 'step.resolve2',
      mark: 'link',
      patch: { phase: 'link', resolved: [...KERNEL_SYMBOLS] },
    },
    {
      key: 'step.init',
      mark: 'init',
      patch: {
        phase: 'run',
        log: ['hello: loaded'],
        registered: true,
        shell: { cmd: 'sudo insmod hello.ko', result: '$' },
      },
    },
    {
      key: 'step.use',
      mark: 'ops',
      patch: {
        phase: 'run',
        shell: { cmd: 'cat /dev/hello', result: 'Hello from the kernel' },
        // cat calls read() until it returns 0 (end of file): the handler runs twice
        log: ['hello: loaded', 'hello: read()', 'hello: read()'],
      },
    },
    {
      key: 'step.rmmod',
      mark: 'rmmod',
      patch: { phase: 'unload', shell: { cmd: 'sudo rmmod hello', result: '' } },
    },
    {
      key: 'step.exit',
      mark: 'exit',
      patch: {
        phase: 'unload',
        registered: false,
        log: ['hello: loaded', 'hello: read()', 'hello: read()', 'hello: unloaded'],
      },
    },
    {
      key: 'step.free',
      mark: 'free',
      patch: {
        phase: 'unload',
        loaded: false,
        resolved: [],
        memoryKb: 0,
        shell: { cmd: 'sudo rmmod hello', result: '$' },
      },
    },
  ],
  missing: [
    ...LOAD,
    { key: 'step.resolve1', mark: 'link', patch: { phase: 'link', resolved: ['_printk'] } },
    // the call to secret_helper() exists only in this scenario's variant of hello_init()
    { key: 'step.unknown', mark: ['link', 'unknown'], patch: { phase: 'link' } },
    {
      key: 'step.abort',
      mark: 'load-fail',
      patch: {
        phase: 'link',
        loaded: false,
        resolved: [],
        memoryKb: 0,
        log: ['hello: Unknown symbol secret_helper (err -2)'],
        shell: {
          cmd: 'sudo insmod hello.ko',
          result: 'insmod: ERROR: could not insert module hello.ko: Unknown symbol in module',
        },
      },
    },
  ],
  busy: [
    ...LOAD,
    { key: 'step.resolve1', mark: 'link', patch: { phase: 'link', resolved: ['_printk'] } },
    {
      key: 'step.resolve2',
      mark: 'link',
      patch: { phase: 'link', resolved: [...KERNEL_SYMBOLS] },
    },
    {
      key: 'step.init',
      mark: 'init',
      patch: {
        phase: 'run',
        log: ['hello: loaded'],
        registered: true,
        shell: { cmd: 'sudo insmod hello.ko', result: '$' },
      },
    },
    {
      key: 'step.open',
      mark: 'owner',
      patch: {
        phase: 'run',
        refcount: 1,
        shell: { cmd: 'exec 3< /dev/hello   # fd 3 stays open', result: '$' },
      },
    },
    {
      key: 'step.rmBusy',
      // the refusal is its own branch in delete_module()
      mark: ['rmmod', 'busy'],
      patch: {
        phase: 'unload',
        shell: { cmd: 'sudo rmmod hello', result: 'rmmod: ERROR: Module hello is in use' },
      },
    },
    {
      key: 'step.close',
      mark: 'owner',
      patch: { phase: 'run', refcount: 0, shell: { cmd: 'exec 3<&-', result: '$' } },
    },
    {
      key: 'step.rmmod',
      mark: 'rmmod',
      patch: { phase: 'unload', shell: { cmd: 'sudo rmmod hello', result: '' } },
    },
    {
      key: 'step.exit',
      mark: 'exit',
      patch: { phase: 'unload', registered: false, log: ['hello: loaded', 'hello: unloaded'] },
    },
    {
      key: 'step.free',
      mark: 'free',
      patch: {
        phase: 'unload',
        loaded: false,
        resolved: [],
        memoryKb: 0,
        shell: { cmd: 'sudo rmmod hello', result: '$' },
      },
    },
  ],
};

export const EXPORTED = KERNEL_SYMBOLS;

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  let s = base();
  const steps: Step<State, StringKey>[] = [
    { state: s, narration: { key: `init.${scenario}` as StringKey }, marks: [] },
  ];
  for (const sc of SCRIPTS[scenario]) {
    s = { ...s, ...sc.patch };
    steps.push({ state: s, narration: { key: sc.key }, marks: [sc.mark].flat() });
  }
  return steps;
}

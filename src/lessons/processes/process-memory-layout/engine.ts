import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['normal', 'leak'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Region = 'text' | 'data' | 'bss' | 'heap' | 'stack';
export const REGIONS: Region[] = ['stack', 'heap', 'bss', 'data', 'text'];

export interface Frame {
  fn: string;
  /** `nameKey`/`valueKey` replace `name`/`value` with localized text in the view. */
  vars: { name: string; value: string; nameKey?: StringKey; valueKey?: StringKey }[];
}
export interface HeapBlock {
  addr: string;
  size: number;
  live: boolean;
  content: string;
}
export interface Global {
  name: string;
  value: string;
}

export interface State {
  /** Region that the current line touches. */
  active: Region[];
  data: Global[];
  bss: Global[];
  heap: HeapBlock[];
  stack: Frame[];
  /** Program break / top of the stack, only for display. */
  heapTop: string;
  /** False before the loader maps the program, so the diagram is empty. */
  loaded: boolean;
  exited: boolean;
}

/** Fixed, illustrative addresses (real ones are randomized by ASLR). */
export const ADDR = {
  text: '0x401000',
  data: '0x404000',
  bss: '0x404010',
  heap: '0x1a2b000',
  stack: '0x7ffd3c10e000', // a typical x86-64 user stack address (12 hex digits)
} as const;
/** Start of the kernel half of an x86-64 address space (4-level paging); drawn above the stack. */
export const KERNEL_ADDR = '0xffff800000000000';
/** Contents of the text segment; `noteKey` adds a localized annotation after the code name. */
export const TEXT_ITEMS: readonly { code: string; noteKey?: StringKey }[] = [
  { code: 'main()' },
  { code: 'square()' },
  { code: '"hi"', noteKey: 'text.literal' },
];

const empty = (): State => ({
  active: [],
  data: [],
  bss: [],
  heap: [],
  stack: [],
  heapTop: ADDR.heap,
  loaded: false,
  exited: false,
});

export function simulate(scenario: ScenarioId = 'normal'): Trace<State, StringKey> {
  const steps: Step<State, StringKey>[] = [];
  let s = empty();
  const push = (
    key: StringKey,
    mark: string,
    patch: Partial<State>,
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks: [mark] });
  };
  push('step.file', 'init', {});
  push('step.load', 'globals', {
    active: ['text', 'data', 'bss'],
    loaded: true,
    data: [
      { name: 'g_init', value: '42' },
      { name: 'msg', value: '→ "hi"' },
    ],
    bss: [
      { name: 'g_zero', value: '0' },
      { name: 's_counter', value: '0' },
    ],
  });
  push('step.start', 'main', {
    active: ['stack'],
    stack: [
      {
        fn: 'main',
        vars: [
          { name: 'local', value: '?' },
          { name: 'p', value: '?' },
          { name: 'r', value: '?' },
        ],
      },
    ],
  });
  push('step.local', 'local', {
    active: ['stack'],
    stack: [
      {
        fn: 'main',
        vars: [
          { name: 'local', value: '5' },
          { name: 'p', value: '?' },
          { name: 'r', value: '?' },
        ],
      },
    ],
  });
  push('step.malloc', 'malloc', {
    active: ['heap', 'stack'],
    heap: [{ addr: ADDR.heap, size: 16, live: true, content: '?' }],
    heapTop: '0x1a4c000',
    stack: [
      {
        fn: 'main',
        vars: [
          { name: 'local', value: '5' },
          { name: 'p', value: ADDR.heap },
          { name: 'r', value: '?' },
        ],
      },
    ],
  });
  push('step.call', 'call', {
    active: ['stack', 'text'],
    stack: [
      {
        fn: 'main',
        vars: [
          { name: 'local', value: '5' },
          { name: 'p', value: ADDR.heap },
          { name: 'r', value: '?' },
        ],
      },
      {
        fn: 'square',
        vars: [
          { name: 'x', value: '5' },
          {
            name: 'return address',
            value: 'main()',
            nameKey: 'frame.retAddr',
            valueKey: 'frame.retValue',
          },
        ],
      },
    ],
  });
  push('step.ret', 'square', {
    active: ['stack'],
    stack: [
      {
        fn: 'main',
        vars: [
          { name: 'local', value: '5' },
          { name: 'p', value: ADDR.heap },
          { name: 'r', value: '25' },
        ],
      },
    ],
  });
  push('step.store', 'store', {
    active: ['heap'],
    heap: [{ addr: ADDR.heap, size: 16, live: true, content: '25' }],
  });
  if (scenario === 'normal') {
    push('step.free', 'free', {
      active: ['heap'],
      heap: [{ addr: ADDR.heap, size: 16, live: false, content: '25' }],
    });
  } else {
    push('step.leak', 'leak', { active: ['heap'] });
  }
  push('step.return', 'return', { active: ['stack'], stack: [], exited: true });
  push(scenario === 'normal' ? 'step.end' : 'step.endLeak', 'end', {
    active: [],
    loaded: false,
    heap: scenario === 'normal' ? s.heap : [],
  });
  return steps;
}

/** Layout rule shown in the lesson: addresses of the regions, from low to high. */
export const ORDER_LOW_TO_HIGH: Region[] = ['text', 'data', 'bss', 'heap', 'stack'];

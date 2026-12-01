import { deepFreeze } from '@/engine/freeze';
import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Three walkthroughs of the same program (main.c calls printf):
 *  - static:  the linker copies printf’s object code into every executable; two programs = two copies.
 *  - dynamic: the executable only records “needs libc.so”; the dynamic linker maps one shared copy, and
 *             calls go through a PLT stub and a GOT slot that is filled in on the first call (lazy binding).
 *  - dlopen:  a running program loads a plugin by name at run time.
 * Sizes are illustrative, not measurements. Lazy binding is the classic textbook flow; Ubuntu's compiler
 * links with -z now (BIND_NOW) by default, Fedora builds its packages that way, and hardened builds do so
 * everywhere, resolving everything at startup instead.
 */

export const SCENARIOS = ['static', 'dynamic', 'dlopen'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase = 'compile' | 'link' | 'load' | 'run' | 'second' | 'unload';
export const PHASES: Phase[] = ['compile', 'link', 'load', 'run', 'second', 'unload'];

/** The stages that really occur in a scenario (dlopen has no compile/link and no second process). */
export function phasesFor(scenario: ScenarioId): Phase[] {
  return scenario === 'dlopen'
    ? ['run', 'load', 'unload']
    : ['compile', 'link', 'load', 'run', 'second'];
}

export type FileKind = 'src' | 'obj' | 'lib' | 'exe' | 'so';
export interface FileItem {
  name: string;
  kind: FileKind;
  /** Illustrative size in KB. */
  kb: number;
}
export interface Seg {
  key: StringKey;
  /** Backed by a physical copy that other processes also map. */
  shared: boolean;
}
export interface Proc {
  id: 'P1' | 'P2';
  program: string;
  segs: Seg[];
}
export type GotValue = 'none' | 'stub' | 'resolved';
export interface GotEntry {
  sym: string;
  value: GotValue;
  /** 'got': a PLT/GOT slot; 'dlsym': just a pointer the program keeps. */
  via: 'got' | 'dlsym';
}

export interface LinkState {
  index: number;
  phase: Phase;
  files: FileItem[];
  procs: Proc[];
  got: GotEntry[];
  /** Physical copies of printf’s code currently in memory. */
  libCopies: number;
  focus: string | null;
}

const SRC: FileItem = { name: 'main.c', kind: 'src', kb: 1 };
const OBJ: FileItem = { name: 'main.o', kind: 'obj', kb: 2 };
const LIBA: FileItem = { name: 'libc.a', kind: 'lib', kb: 5000 };
const LIBSO: FileItem = { name: 'libc.so', kind: 'so', kb: 2000 };
const PLUGIN: FileItem = { name: 'plugin.so', kind: 'so', kb: 40 };

export function simulate(scenario: ScenarioId): Trace<LinkState, StringKey> {
  const steps: Step<LinkState, StringKey>[] = [];
  let s: LinkState = {
    index: -1,
    phase: 'compile',
    files: [SRC],
    procs: [],
    got: [],
    libCopies: 0,
    focus: null,
  };
  const push = (
    patch: Partial<LinkState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    // Deep: Proc objects and their segment lists are shared between steps.
    s = deepFreeze({ ...s, ...patch });
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const setGot = (value: GotValue): GotEntry[] => [{ sym: 'printf', value, via: 'got' }];

  if (scenario === 'static') {
    push({}, 'static.start', {}, []);
    push({ files: [SRC, OBJ], focus: 'main.o' }, 'static.compile', {}, ['compile']);
    push({ files: [SRC, OBJ, LIBA], phase: 'link', focus: 'libc.a' }, 'static.linkNeeds', {}, [
      'link-static',
    ]);
    const exe: FileItem = { name: 'prog1', kind: 'exe', kb: 920 };
    push({ files: [SRC, OBJ, LIBA, exe], focus: 'prog1' }, 'static.link', { kb: exe.kb }, [
      'link-static',
    ]);
    push(
      {
        phase: 'load',
        procs: [
          {
            id: 'P1',
            program: 'prog1',
            segs: [
              { key: 'seg.mainPrintf', shared: false },
              { key: 'seg.data', shared: false },
            ],
          },
        ],
        libCopies: 1,
        focus: 'P1',
      },
      'static.load',
      {},
      ['load'],
    );
    push({ phase: 'run', focus: 'P1' }, 'static.run', {}, []);
    const exe2: FileItem = { name: 'prog2', kind: 'exe', kb: 910 };
    push(
      {
        phase: 'second',
        files: [...s.files, exe2],
        procs: [
          ...s.procs,
          {
            id: 'P2',
            program: 'prog2',
            segs: [
              { key: 'seg.otherPrintf', shared: false },
              { key: 'seg.data', shared: false },
            ],
          },
        ],
        libCopies: 2,
        focus: 'P2',
      },
      'static.second',
      {},
      [],
    );
    push({ focus: null }, 'static.done', { n: 2 }, []);
    return steps;
  }

  if (scenario === 'dynamic') {
    push({}, 'dyn.start', {}, []);
    push({ files: [SRC, OBJ], focus: 'main.o' }, 'dyn.compile', {}, ['compile']);
    push({ files: [SRC, OBJ, LIBSO], phase: 'link', focus: 'libc.so' }, 'dyn.linkNeeds', {}, [
      'link-dyn',
    ]);
    const exe: FileItem = { name: 'prog1', kind: 'exe', kb: 20 };
    push({ files: [SRC, OBJ, LIBSO, exe], focus: 'prog1' }, 'dyn.link', { kb: exe.kb }, [
      'link-dyn',
    ]);
    push(
      {
        phase: 'load',
        procs: [
          {
            id: 'P1',
            program: 'prog1',
            segs: [
              { key: 'seg.mainPlt', shared: false },
              { key: 'seg.gotData', shared: false },
              // exec also maps the program interpreter named in the executable
              { key: 'seg.ldso', shared: true },
            ],
          },
        ],
        got: setGot('stub'),
        focus: 'P1',
      },
      'dyn.load',
      {},
      // a dynamically linked executable names an interpreter (PT_INTERP); a static one does not
      ['load', 'load-interp'],
    );
    push(
      {
        procs: [
          {
            id: 'P1',
            program: 'prog1',
            segs: [
              { key: 'seg.mainPlt', shared: false },
              { key: 'seg.gotData', shared: false },
              { key: 'seg.ldso', shared: true },
              { key: 'seg.libc', shared: true },
            ],
          },
        ],
        libCopies: 1,
        focus: 'seg.libc',
      },
      'dyn.ldso',
      {},
      ['ldso', 'got-init'],
    );
    push({ phase: 'run', focus: 'got:printf' }, 'dyn.firstCall', {}, ['plt']);
    push({ got: setGot('resolved'), focus: 'got:printf' }, 'dyn.resolve', {}, ['resolve']);
    push({ focus: 'got:printf' }, 'dyn.secondCall', {}, ['fast']);
    const exe2: FileItem = { name: 'prog2', kind: 'exe', kb: 18 };
    push(
      {
        phase: 'second',
        files: [...s.files, exe2],
        procs: [
          ...s.procs,
          {
            id: 'P2',
            program: 'prog2',
            segs: [
              { key: 'seg.otherPlt', shared: false },
              { key: 'seg.gotData', shared: false },
              { key: 'seg.ldso', shared: true },
              { key: 'seg.libc', shared: true },
            ],
          },
        ],
        focus: 'P2',
      },
      'dyn.second',
      {},
      ['ldso'],
    );
    push({ focus: null }, 'dyn.done', { n: 1 }, []);
    return steps;
  }

  // dlopen
  const exe: FileItem = { name: 'prog1', kind: 'exe', kb: 20 };
  s = {
    ...s,
    files: [exe, LIBSO, PLUGIN],
    phase: 'run',
    procs: [
      {
        id: 'P1',
        program: 'prog1',
        segs: [
          { key: 'seg.mainPlt', shared: false },
          { key: 'seg.ldso', shared: true },
          { key: 'seg.libc', shared: true },
        ],
      },
    ],
    libCopies: 1,
  };
  push({}, 'dl.start', {}, []);
  push({ phase: 'load', focus: 'plugin.so' }, 'dl.open', {}, ['dlopen']);
  push(
    {
      procs: [
        {
          id: 'P1',
          program: 'prog1',
          segs: [
            { key: 'seg.mainPlt', shared: false },
            { key: 'seg.ldso', shared: true },
            { key: 'seg.libc', shared: true },
            { key: 'seg.plugin', shared: true },
          ],
        },
      ],
      focus: 'P1',
    },
    'dl.mapped',
    {},
    ['dlopen'],
  );
  push(
    { phase: 'run', got: [{ sym: 'run', value: 'resolved', via: 'dlsym' }], focus: 'got:run' },
    'dl.sym',
    {},
    ['dlsym'],
  );
  push({ focus: 'got:run' }, 'dl.call', {}, ['call']);
  push(
    {
      procs: [
        {
          id: 'P1',
          program: 'prog1',
          segs: [
            { key: 'seg.mainPlt', shared: false },
            { key: 'seg.ldso', shared: true },
            { key: 'seg.libc', shared: true },
          ],
        },
      ],
      got: [],
      focus: 'P1',
      phase: 'unload',
    },
    'dl.close',
    {},
    ['dlclose'],
  );
  push({ focus: null, phase: 'unload' }, 'dl.done', {}, []);
  return steps;
}

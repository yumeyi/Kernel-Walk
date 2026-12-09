import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Demand paging: a page is brought into memory only when it is referenced. The simulator walks
 * one or more references through the page-fault path. Memory has 4 frames; the address space has
 * 6 legal pages (0–5) and the page table has 2 more entries (6, 7) that are outside the process.
 * The victim, when no frame is free, is the page that was loaded first (FIFO) — only to keep the
 * walkthrough short; choosing victims is the subject of the page-replacement lesson.
 */

export const SCENARIOS = ['free-frame', 'victim', 'illegal', 'pure'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase =
  'access' | 'trap' | 'check' | 'frame' | 'writeback' | 'read' | 'update' | 'restart' | 'terminate';
export const PHASES: Phase[] = [
  'access',
  'trap',
  'check',
  'frame',
  'writeback',
  'read',
  'update',
  'restart',
  'terminate',
];

export const PAGES = 8;
export const LEGAL_PAGES = 6;
export const FRAMES = 4;
export const diskBlock = (page: number) => 100 + page;

export type Op = 'fetch' | 'read' | 'write';
export interface Ref {
  page: number;
  op: Op;
}

export interface PageEntry {
  /** The valid bit of the hardware page table: 1 = in a frame, 0 = not in memory. */
  valid: boolean;
  frame: number | null;
  /** Kept by the OS, not the hardware: is the page part of the process’s address space? */
  legal: boolean;
}

export interface FrameEntry {
  page: number;
  dirty: boolean;
  loadedAt: number;
}

export type Pcb = 'running' | 'blocked' | 'ready' | 'terminated';

export interface DemandState {
  phase: Phase;
  pages: PageEntry[];
  frames: (FrameEntry | null)[];
  ref: Ref | null;
  target: number | null;
  victim: number | null;
  pcb: Pcb;
  kernel: boolean;
  faults: number;
  diskReads: number;
  diskWrites: number;
}

export interface Config {
  readonly frames: readonly (FrameEntry | null)[];
  readonly refs: readonly Ref[];
}

const resident = (page: number, loadedAt: number, dirty = false): FrameEntry => ({
  page,
  dirty,
  loadedAt,
});

export const CONFIGS: Readonly<Record<ScenarioId, Config>> = Object.freeze({
  'free-frame': {
    frames: [resident(0, 1), resident(1, 2), null, null],
    refs: [{ page: 3, op: 'read' }],
  },
  victim: {
    frames: [resident(0, 1, true), resident(1, 2), resident(2, 3), resident(3, 4)],
    refs: [{ page: 4, op: 'read' }],
  },
  illegal: {
    frames: [resident(0, 1), resident(1, 2), null, null],
    refs: [{ page: 7, op: 'read' }],
  },
  pure: {
    frames: [null, null, null, null],
    refs: [
      { page: 0, op: 'fetch' },
      { page: 3, op: 'read' },
      { page: 5, op: 'write' },
      { page: 0, op: 'fetch' },
    ],
  },
});

function initialPages(frames: readonly (FrameEntry | null)[]): PageEntry[] {
  return Array.from({ length: PAGES }, (_, p) => {
    const f = frames.findIndex((e) => e?.page === p);
    return { valid: f >= 0, frame: f >= 0 ? f : null, legal: p < LEGAL_PAGES };
  });
}

const REF_KEY: Record<Op, StringKey> = {
  fetch: 'step.ref.fetch',
  read: 'step.ref.read',
  write: 'step.ref.write',
};

export const simulate = (scenario: ScenarioId) => simulateConfig(CONFIGS[scenario]);

export function simulateConfig(cfg: Config): Trace<DemandState, StringKey> {
  let s: DemandState = {
    phase: 'access',
    pages: initialPages(cfg.frames),
    frames: [...cfg.frames],
    ref: null,
    target: null,
    victim: null,
    pcb: 'running',
    kernel: false,
    faults: 0,
    diskReads: 0,
    diskWrites: 0,
  };
  let clock = 10;
  const steps: Step<DemandState, StringKey>[] = [];
  // Copy-on-write: every step replaces the arrays it changes, earlier snapshots stay untouched.
  const push = (
    patch: Partial<DemandState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    // Snapshots are immutable by contract; freezing makes an accidental mutation fail loudly.
    Object.freeze(s.pages);
    Object.freeze(s.frames);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const setPage = (p: number, e: Partial<PageEntry>) =>
    s.pages.map((x, i) => (i === p ? { ...x, ...e } : x));
  const setFrame = (f: number, e: FrameEntry | null) => s.frames.map((x, i) => (i === f ? e : x));

  push(
    {},
    'step.start',
    {
      frames: FRAMES,
      legal: LEGAL_PAGES,
      last: LEGAL_PAGES - 1,
      resident: cfg.frames.filter(Boolean).length,
    },
    [],
  );

  for (const ref of cfg.refs) {
    const p = ref.page;
    let faulted = false;
    push(
      { ref, target: null, victim: null, phase: 'access' },
      REF_KEY[ref.op],
      { p, v: s.pages[p]!.valid ? 1 : 0 },
      ['access'],
    );
    if (!s.pages[p]!.valid) {
      faulted = true;
      push({ phase: 'trap', kernel: true, faults: s.faults + 1 }, 'step.trap', { p }, ['trap']);
      if (!s.pages[p]!.legal) {
        push(
          { phase: 'terminate', pcb: 'terminated' },
          'step.illegal',
          { p, legal: LEGAL_PAGES - 1 },
          ['check', 'illegal'],
        );
        return steps;
      }
      push({ phase: 'check' }, 'step.legal', { p, block: diskBlock(p) }, ['check']);
      let target = s.frames.findIndex((e) => e === null);
      if (target >= 0) {
        push({ phase: 'frame', target }, 'step.freeFrame', { f: target }, ['find-free']);
      } else {
        let vf = 0;
        s.frames.forEach((e, f) => {
          if (e && e.loadedAt < s.frames[vf]!.loadedAt) vf = f;
        });
        const v = s.frames[vf]!;
        push(
          { phase: 'frame', victim: vf },
          v.dirty ? 'step.victimDirty' : 'step.victim',
          { f: vf, v: v.page },
          ['pick-victim'],
        );
        if (v.dirty) {
          push(
            { phase: 'writeback', pcb: 'blocked', diskWrites: s.diskWrites + 1 },
            'step.writeback',
            { v: v.page, block: diskBlock(v.page) },
            ['writeback'],
          );
        }
        push(
          {
            phase: 'frame',
            pages: setPage(v.page, { valid: false, frame: null }),
            frames: setFrame(vf, null),
            // the victim is gone; from here on the frame is only the read target
            victim: null,
          },
          'step.invalidate',
          { v: v.page, f: vf },
          ['update-victim'],
        );
        target = vf;
        s = { ...s, target };
      }
      push(
        { phase: 'read', pcb: 'blocked', diskReads: s.diskReads + 1 },
        'step.readStart',
        { p, f: target, block: diskBlock(p) },
        // the read starts here; the interrupt that ends it is the next step (Fix16 L-U16-02)
        ['read-start'],
      );
      clock += 1;
      push(
        { pcb: 'ready', frames: setFrame(target, { page: p, dirty: false, loadedAt: clock }) },
        'step.readDone',
        { p, f: target },
        ['read-done'],
      );
      push(
        { phase: 'update', pages: setPage(p, { valid: true, frame: target }) },
        'step.update',
        { p, f: target },
        ['update'],
      );
      push({ phase: 'restart', pcb: 'running', kernel: false }, 'step.restart', { p }, ['restart']);
    }
    const f = s.pages[p]!.frame!;
    const fe = s.frames[f]!;
    const dirties = ref.op === 'write' && !fe.dirty;
    push(
      {
        phase: 'access',
        target: f,
        frames: dirties ? setFrame(f, { ...fe, dirty: true }) : s.frames,
      },
      ref.op === 'write' ? 'step.hitWrite' : faulted ? 'step.hit' : 'step.hitDirect',
      { p, f },
      ['hit'],
    );
  }
  push(
    { phase: 'access', target: null, ref: null },
    'step.done',
    { faults: s.faults, refs: cfg.refs.length },
    [],
  );
  return steps;
}

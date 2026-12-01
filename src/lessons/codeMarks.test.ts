import { describe, expect, it } from 'vitest';
import type { MarkedCode } from '@/engine/code';

/**
 * Code marks name one thing the step runs. A mark that spans several functions, or that is split by
 * another mark inside one function, highlights lines that may not all run in the same step: system-evolution once highlighted `requeue(j)` on every CPU switch because it shared `//@timeshare-switch`
 * with `next_in_queue()` (keep marks distinct per handler/branch).
 *
 * Such marks are allowed only when listed below with the reason the lines really belong to one step:
 *  - path:   one execution path; the lines in between are a branch this path skips
 *  - call:   a call site and the callee it enters, shown together in one step
 *  - region: an explorer region (what the code contains, not what runs)
 *  - both:   the narration says the step does it at every listed place ("the shell forks twice")
 * A new entry needs a reason; a stale entry (the mark is no longer split) fails too.
 */
const ALLOWED: Record<string, string> = {
  'deadlocks/deadlock-prevention code@holdWait': 'region: the hold-and-wait remedies',
  'fs-interface/links code@copy': 'call: copy_file("a", "c") and its body',
  'hardware/boot-process code@initramfs': 'call: spawn /init and the initramfs init it starts',
  'threads/thread-concept code@data': 'region: shared globals',
  'threads/thread-concept code@tls': 'region: thread-local variables',
  'threads/thread-concept code@code': 'region: shared code',
  'threads/thread-concept code@stack': 'region: per-thread stacks',
  'threads/thread-concept code@files': 'region: shared open files',
  'threads/thread-concept code@heap': 'region: the shared heap',
  'virtual-memory/demand-paging code@trap': 'call: the faulting access and the handler entry',
  'virtual-memory/beladys-anomaly code@hit': 'path: the LRU-only line is skipped',
  'virtual-memory/kernel-memory-allocation buddyCode@request':
    'path: the too-big return is skipped',
  'virtual-memory/page-buffering code@alloc-victim': 'path: the dirty write-back has its own mark',
  'virtual-memory/vm-considerations pinCode@victim': 'path: the pinned-skip has its own mark',
  'protection/protection-domains code@call': 'path: the outward reject has its own mark',
  'protection/protection-domains code@exec':
    'path: a plain exec skips the setuid line, which has its own mark',
  'ipc/pipes CODE.shell@fork': 'both: the shell forks twice in this step',
  'ipc/pipes CODE.shell@exec': 'both: ls and wc both exec in this step',
  'ipc/pipes CODE.shell@close-all': 'both: every process closes its pipe ends in this step',
  'system LISTINGS.mutexAsm.code@retry': 'path: the retry loop around the wait',
};

const mods = import.meta.glob<Record<string, unknown>>(
  ['./*/*/code.ts', '!./_templates/**', '../system/listings.ts'],
  { eager: true },
);
const engines = import.meta.glob<Record<string, unknown>>(['./*/*/engine.ts', '!./_templates/**'], {
  eager: true,
});

const isMarked = (x: unknown): x is MarkedCode =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as MarkedCode).code === 'string' &&
  typeof (x as MarkedCode).marks === 'object';

/** Every MarkedCode a code module exports, also through `codeFor(choice)` for the engine's choices. */
function listings(path: string, mod: Record<string, unknown>): [string, MarkedCode][] {
  const engine = engines[path.replace(/code\.ts$/, 'engine.ts')] ?? {};
  const choices = Object.entries(engine)
    .filter(
      ([k, v]) => /^[A-Z_]+S$/.test(k) && Array.isArray(v) && v.every((x) => typeof x === 'string'),
    )
    .flatMap(([, v]) => v as string[]);
  const out = new Map<string, MarkedCode>();
  const walk = (v: unknown, name: string, depth: number) => {
    if (depth > 3) return;
    if (isMarked(v)) {
      out.set(name, v);
    } else if (typeof v === 'function') {
      for (const c of [undefined, ...choices]) {
        try {
          const r: unknown = (v as (a?: string) => unknown)(c);
          if (isMarked(r)) {
            // same listing under any argument: report it once, by its export name
            if (![...out.values()].includes(r)) out.set(c ? `${name}(${c})` : name, r);
          }
        } catch {
          /* not a listing function */
        }
      }
    } else if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      for (const [k, x] of Object.entries(v)) walk(x, `${name}.${k}`, depth + 1);
    }
  };
  for (const [k, v] of Object.entries(mod)) walk(v, k, 0);
  return [...out];
}

/** Line → index of the function (or label) it belongs to: a new one starts at a column-0 header. */
function owners(code: string): number[] {
  let cur = 0;
  return code.split('\n').map((l, i) => {
    if (/^[A-Za-z_.][^;]*[{:]\s*(\/\*.*\*\/)?\s*$/.test(l) && !/^(case|default|else)\b/.test(l))
      cur = i + 1;
    return cur;
  });
}

export function splitMarks(c: MarkedCode): string[] {
  const own = owners(c.code);
  const out: string[] = [];
  for (const [mark, lines] of Object.entries(c.marks)) {
    if (new Set(lines.map((l) => own[l - 1])).size > 1) {
      out.push(mark);
      continue;
    }
    const lo = Math.min(...lines);
    const hi = Math.max(...lines);
    const between = Object.entries(c.marks).some(
      ([m, ls]) => m !== mark && ls.some((l) => l > lo && l < hi && !lines.includes(l)),
    );
    if (between) out.push(mark);
  }
  return out;
}

describe('code marks that span functions or are split by another mark are deliberate', () => {
  const found = new Set<string>();
  for (const [path, mod] of Object.entries(mods)) {
    const file = path.replace(/^\.\.?\//, '').replace(/\/(code|listings)\.ts$|\.ts$/, '');
    for (const [name, c] of listings(path, mod))
      for (const mark of splitMarks(c)) found.add(`${file} ${name.replace(/\(.*\)$/, '')}@${mark}`);
  }

  it('every such mark is listed with a reason', () => {
    expect([...found].filter((k) => !(k in ALLOWED)).sort()).toEqual([]);
  });
  it('the list has no stale entries', () => {
    expect(Object.keys(ALLOWED).filter((k) => !found.has(k))).toEqual([]);
  });
});

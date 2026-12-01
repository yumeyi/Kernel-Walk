import { describe, expect, it } from 'vitest';
import type { MarkedCode } from '@/engine/code';
import {
  candidates,
  codeMods,
  dirOf,
  engines,
  format,
  isTrace,
  presets,
  stringMods,
} from './_testkit';

/**
 * The highlighted code must follow the narration. Scripted step lessons kept running several lines in
 * one step while marking only one of them (system-organization, interrupts, multiprocessor-architecture,
 * kernel-modules), or kept one function header lit for every hop (kernel-architectures). Two checks,
 * over every lesson whose `code.ts` exports one `code` listing:
 *
 *  - named call: a step (not the first or last) whose English narration names `fn()`, where the listing
 *    calls or defines `fn` (or its simplified `my_fn`), highlights a line with that call or a line inside
 *    that function.
 *  - moving highlight: no run of 4 or more consecutive steps with different narration keys highlights
 *    exactly the same lines.
 *
 * An exception needs the reason the narration and the highlight still agree; stale entries fail.
 */
const NAMED_CALL_OK: Record<string, string> = {
  'io-systems/io-request-lifecycle err.wakeup page_cache_insert()':
    'not run: the narration says sys_read() skips it',
  'kernel-interface/system-call-path err.call printf()':
    'not run: the application calls write() without printf()',
  'os-structure/kernel-modules step.init device_create()':
    'not run: names what a different module would call to get a udev node',
};

const SAME_LINES_OK: Record<string, string> = {
  'kernel-interface/api-vs-syscall':
    'the listing shows only the caller: the libc work and the system calls behind one call line have no code of their own (the strace panel shows them)',
  'security/buffer-overflow':
    'one strcpy() line overwrites the stack frame region by region; each step names the region it reaches',
};

const RUN = 4;

type Rec = Record<string, unknown>;
type TraceStep = { narration: { key: string; params?: Rec }; marks?: string[] };

const isMarked = (x: unknown): x is MarkedCode =>
  typeof x === 'object' &&
  x !== null &&
  typeof (x as MarkedCode).code === 'string' &&
  typeof (x as MarkedCode).marks === 'object';

/** Line → 1-based line of the header of the function it belongs to (0 before the first one). */
function owners(lines: string[]): number[] {
  let cur = 0;
  return lines.map((l, i) => {
    if (/^[A-Za-z_.][^;]*[{:]\s*(\/\*.*\*\/)?\s*$/.test(l) && !/^(case|default|else)\b/.test(l))
      cur = i + 1;
    else if (/^\{\s*$/.test(l) && i > 0) cur = i; // brace on its own line: the header is above it
    return cur;
  });
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function narrationMarkIssues(
  id: string,
  code: MarkedCode,
  en: Record<string, string>,
  trace: TraceStep[],
): { calls: string[]; same: string[] } {
  const lines = code.code.split('\n');
  const own = owners(lines);
  const calls: string[] = [];
  const same: string[] = [];
  let run = new Set<string>();
  let prev = '';
  const flush = () => {
    if (run.size >= RUN) same.push(`${id}: ${[...run].join(', ')} all highlight line(s) ${prev}`);
  };
  trace.forEach((s, i) => {
    const hl = [...new Set((s.marks ?? []).flatMap((m) => code.marks[m] ?? []))].sort(
      (a, b) => a - b,
    );
    const key = hl.join(',');
    if (hl.length > 0 && key === prev) run.add(s.narration.key);
    else {
      flush();
      run = new Set([s.narration.key]);
    }
    prev = key;
    if (hl.length === 0 || i === 0 || i === trace.length - 1) return;
    const text = format(en[s.narration.key] ?? '', s.narration.params as never);
    for (const m of text.matchAll(/\b([A-Za-z_]\w*)\(\)/g)) {
      const re = new RegExp(`\\b(my_)?${escape(m[1]!)}\\s*\\(`);
      if (!lines.some((l) => re.test(l))) continue;
      const shown = hl.some(
        (n) => re.test(lines[n - 1]!) || (own[n - 1]! > 0 && re.test(lines[own[n - 1]! - 1]!)),
      );
      if (!shown) calls.push(`${id} ${s.narration.key} ${m[1]!}()`);
    }
  });
  flush();
  return { calls, same };
}

describe('the code highlight follows the narration', () => {
  const calls = new Set<string>();
  const same = new Map<string, string>();
  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const id = dir.slice(2);
    const list = presets[`${dir}/presets.ts`]?.PRESETS;
    const strings = stringMods[`${dir}/strings.ts`]?.strings;
    const code: unknown = codeMods[`${dir}/code.ts`]?.code;
    if (!strings || !Array.isArray(list) || !isMarked(code)) continue;
    const simulate = Object.entries(engines[path]!).find(
      ([k, v]) => /^simulate/.test(k) && typeof v === 'function',
    )?.[1] as ((...a: unknown[]) => unknown) | undefined;
    if (!simulate) continue;
    for (const preset of list as Rec[])
      for (const args of candidates(engines[path]!, preset)) {
        let trace: unknown;
        try {
          trace = simulate(...args);
        } catch {
          continue;
        }
        if (!isTrace(trace, strings)) continue;
        const r = narrationMarkIssues(id, code, strings.en, trace as TraceStep[]);
        for (const c of r.calls) calls.add(c);
        for (const s of r.same) if (!same.has(id)) same.set(id, s);
      }
  }

  it('a step that names a function from the listing highlights it', () => {
    expect([...calls].filter((k) => !(k in NAMED_CALL_OK)).sort()).toEqual([]);
  });
  it('the highlight moves when the narration moves on', () => {
    expect([...same].filter(([id]) => !(id in SAME_LINES_OK)).map(([, s]) => s)).toEqual([]);
  });
  it('the exception lists have no stale entries', () => {
    expect(Object.keys(NAMED_CALL_OK).filter((k) => !calls.has(k))).toEqual([]);
    expect(Object.keys(SAME_LINES_OK).filter((k) => !same.has(k))).toEqual([]);
  });
  it('the checks catch a header-only highlight and a highlight that never moves', () => {
    const code: MarkedCode = {
      code: 'void f(void) {\n    g();\n}\nvoid h(void) {\n    k();\n}',
      marks: { f: [1], h: [4], k: [5] },
    };
    const en = { a: 'start', b: 'f() runs.', c: 'h() runs.', d: 'x', z: 'end' };
    const step = (key: string, marks: string[]) => ({ narration: { key }, marks });
    // the lit k() line is inside h(): that counts for h(); g() is never lit
    expect(
      narrationMarkIssues('t', code, { ...en, b: 'f() calls g().' }, [
        step('a', ['f']),
        step('b', ['f']),
        step('c', ['k']),
        step('z', ['h']),
      ]).calls,
    ).toEqual(['t b g()']);
    expect(
      narrationMarkIssues(
        't',
        code,
        en,
        ['a', 'b', 'c', 'd', 'z'].map((k) => step(k, ['f'])),
      ).same,
    ).toHaveLength(1);
  });
});

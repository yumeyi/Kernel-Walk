import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { codeFor } from './code';
import { SCENARIOS, simulate } from './engine';
import { strings } from './strings';

const end = (id: (typeof SCENARIOS)[number]) => simulate(id).at(-1)!.state;
const at = (id: (typeof SCENARIOS)[number], key: string) =>
  simulate(id).find((s) => s.narration.key === key)!.state;
const v = (vars: { name: string; value: string }[], n: string) =>
  vars.find((x) => x.name === n)?.value;

describe('threading issues', () => {
  it('fork: the child has only the calling thread, but inherits the locked mutex', () => {
    const s = at('fork', 'fork.fork');
    const child = s.procs[1]!;
    expect(child.threads.map((t) => t.state)).toEqual(['running', 'absent']);
    expect(v(child.vars, 'mutex m')).toContain('locked');
    expect(end('fork').output).toEqual(['hello from the new program']);
    expect(at('fork', 'fork.exec').procs[1]!.vars).toEqual([]); // exec discards the old image
  });
  it('async cancel: dies between debit and credit, breaking a + b and leaving the lock held', () => {
    const s = at('async', 'async.cancel');
    expect(s.procs[0]!.threads[1]!.state).toBe('dead');
    expect(Number(v(s.procs[0]!.vars, 'a')) + Number(v(s.procs[0]!.vars, 'b'))).toBe(190);
    expect(v(s.procs[0]!.vars, 'lock')).toContain('held');
    expect(end('async').procs[0]!.threads[0]!.state).toBe('blocked');
  });
  it('the "never executed" credit step highlights no code (L-threads-08)', () => {
    const step = simulate('async').find((x) => x.narration.key === 'async.broken')!;
    expect(step.marks).toEqual([]);
  });
  it('deferred cancel: the request stays pending until the cancellation point, with a + b intact', () => {
    const pend = at('deferred', 'deferred.cancel');
    expect(pend.procs[0]!.threads[1]!.state).toBe('running');
    expect(pend.procs[0]!.threads[1]!.badge).toBe('badge.cancelPending');
    const s = end('deferred').procs[0]!;
    expect(s.threads[1]!.state).toBe('dead');
    expect(Number(v(s.vars, 'a')) + Number(v(s.vars, 'b'))).toBe(200);
    expect(v(s.vars, 'lock')).toBe('free');
  });
  it('signal: threads inherit the mask; the process-directed signal reaches the only unblocked thread', () => {
    expect(at('signal', 'signal.create').procs[0]!.threads.map((t) => t.badge)).toEqual([
      'badge.blocked',
      'badge.blocked',
      'badge.blocked',
    ]);
    expect(at('signal', 'signal.kill').output).toEqual(['T2 handled']);
    expect(end('signal').procs[0]!.threads[1]!.badge).toBe('badge.pending');
  });
  it('tls: the shared variable is overwritten but each thread keeps its own copy', () => {
    const s = end('tls');
    expect(v(s.procs[0]!.vars, 'shared_err')).toBe('2');
    expect(v(s.procs[0]!.threads[1]!.vars, 'tls_err')).toBe('1');
    expect(v(s.procs[0]!.threads[2]!.vars, 'tls_err')).toBe('2');
    expect(s.output).toEqual(['T1: shared=2 tls=1', 'T2: shared=2 tls=2']);
  });
  it('every step emits valid strings keys, badges and code marks; states are not mutated between steps', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const id of SCENARIOS) {
      const trace = simulate(id);
      const snapshots = trace.map((s) => JSON.stringify(s.state));
      trace.forEach((s, i) => {
        expect(keys.has(s.narration.key), s.narration.key).toBe(true);
        for (const m of s.marks ?? []) expect(codeFor(id).marks[m], `${id}:${m}`).toBeDefined();
        for (const p of s.state.procs)
          for (const t of p.threads) if (t.badge) expect(keys.has(t.badge), t.badge).toBe(true);
        expect(JSON.stringify(s.state)).toBe(snapshots[i]);
      });
    }
  });
  it('Fix16 L-U05-07: “main creates T1 and T2” highlights both pthread_create lines', () => {
    const c = codeFor('signal');
    const lines = c.code.split('\n');
    expect(c.marks.create!.map((n) => lines[n - 1]!.trim().slice(0, 18))).toEqual([
      'pthread_create(&t1',
      'pthread_create(&t2',
    ]);
  });
  it('the signal and tls summaries highlight no code', () => {
    for (const id of ['signal', 'tls'] as const) expect(simulate(id).at(-1)!.marks, id).toEqual([]);
  });
  it('every code mark of every scenario listing is highlighted by some step', () => {
    for (const id of SCENARIOS) expect(unusedMarks(codeFor(id), [simulate(id)]), id).toEqual([]);
  });
});

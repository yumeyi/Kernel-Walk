import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { codeFor } from './code';
import { SCENARIOS, simulate } from './engine';
import { strings } from './strings';

const end = (id: (typeof SCENARIOS)[number]) => simulate(id).at(-1)!.state;

describe('pthreads walkthroughs', () => {
  it('basic: join delivers each thread’s return value, joins both, and ends the process', () => {
    const s = end('basic');
    expect(s.output).toEqual(['worker 0 returned 9', 'worker 1 returned 16']);
    expect(s.workers.map((w) => w.state)).toEqual(['reaped', 'reaped']);
    expect(s.alive).toBe(false);
  });
  it('basic: joining an already-finished thread does not block', () => {
    const t = simulate('basic');
    const idx = t.findIndex((x) => x.narration.key === 'basic.joinNow');
    expect(t[idx - 1]!.state.workers[1]!.state).toBe('finished');
    expect(t[idx]!.state.main).toBe('running');
  });
  it('bug: every thread reads the loop variable after the loop ended, so all see 3', () => {
    const s = end('bug');
    expect(s.output).toEqual(['thread 3', 'thread 3', 'thread 3']);
    expect(s.workers.every((w) => w.arg === '&i')).toBe(true);
  });
  it('fix: each thread reads its own slot', () => {
    const s = end('fix');
    expect(s.output).toEqual(['thread 0', 'thread 1', 'thread 2']);
    expect(s.slots).toEqual([0, 1, 2]);
    expect(new Set(s.workers.map((w) => w.arg)).size).toBe(3);
  });
  it('detach: returning from main kills the detached worker before it prints', () => {
    const s = end('detach');
    expect(s.workers[0]!.state).toBe('killed');
    expect(s.output).toEqual(['main: done']);
  });
  it('every step emits valid strings keys and code marks; states are not mutated between steps', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const id of SCENARIOS) {
      const trace = simulate(id);
      const snapshots = trace.map((s) => JSON.stringify(s.state));
      trace.forEach((s, i) => {
        expect(keys.has(s.narration.key), s.narration.key).toBe(true);
        for (const m of s.marks ?? []) expect(codeFor(id).marks[m], `${id}:${m}`).toBeDefined();
        expect(JSON.stringify(s.state)).toBe(snapshots[i]);
      });
    }
  });
  it('the bug and fix scenarios end on main’s return only: every join has already returned', () => {
    for (const id of ['bug', 'fix'] as const)
      expect(simulate(id).at(-1)!.marks, id).toEqual(['exit']);
  });
  it('every code mark of every scenario listing is highlighted by some step', () => {
    for (const id of SCENARIOS) expect(unusedMarks(codeFor(id), [simulate(id)]), id).toEqual([]);
  });
});

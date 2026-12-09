import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { code } from './code';
import { LIMITS, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (a: Action[]) => simulate(a).at(-1)!.state;

describe('open-file tables', () => {
  it('opening the same file twice gives independent offsets', () => {
    const s = last([
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'read', proc: 0, fd: 3 },
    ]);
    expect(s.entries.map((e) => e.offset)).toEqual([10, 0]);
    expect(s.inodes.find((n) => n.ino === 12)!.opens).toBe(2);
  });

  it('dup shares the entry and the offset', () => {
    const s = last([
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'dup', proc: 0, fd: 3 },
      { kind: 'read', proc: 0, fd: 4 },
    ]);
    expect(s.procs[0]!.fds.map((d) => d.entry)).toEqual([1, 1]);
    expect(s.entries[0]).toMatchObject({ offset: 10, refs: 2 });
  });

  it('fork shares entries; the entry dies with its last descriptor', () => {
    const s0: Action[] = [
      { kind: 'open', proc: 0, file: 'log' },
      { kind: 'fork', proc: 0 },
    ];
    expect(last(s0).entries[0]!.refs).toBe(2);
    const s1 = last([...s0, { kind: 'close', proc: 0, fd: 3 }]);
    expect(s1.entries).toHaveLength(1);
    // one other descriptor left: `n` = 1 picks the singular sentence (phase 4 plural)
    expect(simulate([...s0, { kind: 'close', proc: 0, fd: 3 }]).at(-1)!.narration).toMatchObject({
      key: 'step.closeShared',
      params: { n: 1 },
    });
    const s2 = last([...s0, { kind: 'close', proc: 0, fd: 3 }, { kind: 'close', proc: 1, fd: 3 }]);
    expect(s2.entries).toHaveLength(0);
    expect(s2.inodes.every((n) => n.opens === 0)).toBe(true);
  });

  it('reads stop at end of file and the lowest free fd is reused', () => {
    const reads: Action[] = Array.from({ length: 4 }, () => ({ kind: 'read', proc: 0, fd: 3 }));
    const s = last([{ kind: 'open', proc: 0, file: 'log' }, ...reads]);
    expect(s.entries[0]!.offset).toBe(20);
    const r = last([
      { kind: 'open', proc: 0, file: 'log' },
      { kind: 'open', proc: 0, file: 'log' },
      { kind: 'close', proc: 0, fd: 3 },
      { kind: 'open', proc: 0, file: 'notes' },
    ]);
    expect(r.procs[0]!.fds.map((d) => d.fd)).toEqual([3, 4]);
  });

  it('never throws on invalid or worst-case input and respects LIMITS', () => {
    const bad = simulate([
      { kind: 'read', proc: 0, fd: 9 },
      { kind: 'close', proc: 5, fd: 3 },
      { kind: 'dup', proc: 0, fd: 3 },
    ]);
    expect(bad.at(-1)!.state.entries).toHaveLength(0);
    const many: Action[] = Array.from({ length: 200 }, (_, i) =>
      i % 5 === 4 ? { kind: 'fork', proc: 0 } : { kind: 'open', proc: 0, file: 'notes' },
    );
    const t = simulate(many);
    expect(t).toHaveLength(LIMITS.maxActions + 1);
    expect(t.at(-1)!.state.procs.length).toBeLessThanOrEqual(LIMITS.maxProcs);
    expect(t.at(-1)!.state.procs[0]!.fds.length).toBeLessThanOrEqual(LIMITS.maxFds);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    // shareoff.c, line by line: each call highlights its own line.
    const script: Action[] = [
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'dup', proc: 0, fd: 3 },
      { kind: 'fork', proc: 0 },
      { kind: 'read', proc: 1, fd: 3 },
      { kind: 'close', proc: 1, fd: 3 },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'read', proc: 0, fd: 4 },
      { kind: 'close', proc: 0, fd: 4 },
      { kind: 'close', proc: 0, fd: 3 },
    ];
    const t = simulate(script);
    expect(t.slice(1).map((x) => x.marks?.[0])).toEqual([
      'open',
      'read',
      'dup',
      'fork',
      'read-child',
      'close-child',
      'read-parent',
      'read-dup',
      'close-dup',
      'close',
    ]);
    expect(unusedMarks(code, [t])).toEqual([]);
  });
  it('counts that can be 1 are not followed by a plural noun', () => {
    expect(strings.en['svg.entry']).not.toMatch(/\{refs\} refs/);
    expect(strings.en['step.fork']).not.toMatch(/\{n\} entries/);
  });
});

describe('Fix4 open-file-tables findings', () => {
  const marksOf = (a: Action[]) => simulate(a).map((x) => x.marks?.[0]);

  it('the dup line is chosen by how the descriptor was made, not by its number (L-fs-interface-06)', () => {
    // dup preset: closing fd 4 (made by dup) is close(fd2)
    const dup = PRESETS.find((p) => p.id === 'dup')!.actions;
    const t = simulate(dup);
    dup.forEach((a, i) => {
      if (a.kind === 'close' && a.fd === 4) expect(t[i + 1]!.marks).toEqual(['close-dup']);
    });
    // dup into a lower number: fd 3 is the duplicate, fd 4 the original
    const low: Action[] = [
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'close', proc: 0, fd: 3 },
      { kind: 'dup', proc: 0, fd: 4 },
      { kind: 'read', proc: 0, fd: 4 },
      { kind: 'read', proc: 0, fd: 3 },
    ];
    expect(marksOf(low).slice(-2)).toEqual(['read', 'read-dup']);
  });

  it('the parent reading its original after fork lights the after-fork line (L-fs-interface-06)', () => {
    const fork = PRESETS.find((p) => p.id === 'fork')!.actions;
    expect(marksOf(fork)[5]).toBe('read-parent');
  });

  it('fork narration counts descriptors, not entries (L-fs-interface-07)', () => {
    expect(strings.en['step.fork']).toContain('descriptors: {n}');
  });

  it('Fix16 L-U20-05: a fork with nothing open does not say offsets are shared', () => {
    const t = simulate([{ kind: 'fork', proc: 0 }]);
    expect(t.at(-1)!.narration).toMatchObject({ key: 'step.forkEmpty', params: { n: 0 } });
    expect(strings.en['step.forkEmpty']).not.toContain('share offsets');
    expect(strings['zh-TW']['step.forkEmpty']).toContain('不共用位移量');
  });
});

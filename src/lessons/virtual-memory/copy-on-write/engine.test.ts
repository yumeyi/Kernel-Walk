import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  predictAnswer,
  FRAMES,
  MAX_OPS,
  PAGES,
  formatOps,
  normalize,
  parseOps,
  simulate,
  usedFrames,
  type CowState,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (ops: string) => simulate({ ops: parseOps(ops) });
const last = (ops: string): CowState => run(ops).at(-1)!.state;

describe('copy-on-write', () => {
  it('fork copies no page: reference counts go up, writable pages become read-only + cow in both', () => {
    const s = last('fork');
    expect(s.stats.copies).toBe(0);
    expect(s.refs.slice(0, 4)).toEqual([2, 2, 2, 2]);
    expect(usedFrames(s.refs)).toBe(4);
    for (const t of [s.A!, s.B!]) {
      expect(t[0]).toMatchObject({ writable: false, cow: false }); // code: read-only already
      expect(t[2]).toMatchObject({ writable: false, cow: true });
      expect(t[3]).toMatchObject({ writable: false, cow: true });
    }
    expect(s.stats.eagerCopies).toBe(2);
  });

  it('first writer copies, the second (last owner) just regains write permission', () => {
    const s = last('fork, B:W:2, A:W:2');
    expect(s.stats.copies).toBe(1);
    expect(s.stats.faults).toBe(2);
    expect(s.refs[2]).toBe(1);
    expect(s.B![2]!.frame).not.toBe(2); // B moved to a new frame
    expect(s.A![2]).toMatchObject({ frame: 2, writable: true, cow: false });
    expect(s.B![2]).toMatchObject({ writable: true, cow: false });
  });

  it('a write to a code page is SIGSEGV, not a copy', () => {
    const t = run('fork, A:W:0');
    const s = t.at(-1)!.state;
    expect(t.map((x) => x.state.stage)).toContain('segv');
    expect(s.stats.copies).toBe(0);
    // Fix16 M-U16-01: SIGSEGV kills A, so its share of the code frame goes
    expect(s.refs[0]).toBe(1);
    expect(s.A).toBeNull();
  });

  it('Fix16 M-U16-01: a process killed by SIGSEGV is gone: its later operations are ignored', () => {
    const t = run('fork, A:W:0, A:W:2, A:R:3, exit A, B:W:2');
    const killed = t.findIndex((x) => x.narration.key === 'step.killed');
    expect(t[killed - 1]!.state.stage).toBe('segv');
    expect(t[killed]!.marks).toEqual(['exit']);
    const after = t
      .slice(killed + 1)
      .filter((x) => x.state.op?.kind !== 'access' || x.state.op.pid === 'A');
    expect(
      after.filter((x) => x.narration.key === 'step.ignoreProc').length,
    ).toBeGreaterThanOrEqual(3);
    expect(t.at(-1)!.state.stats.copies).toBe(0);
  });

  it('Fix16 M-U16-01: the segv preset ends with both processes gone and every frame free', () => {
    const s = simulate(PRESETS.find((p) => p.id === 'segv')!.input).at(-1)!.state;
    expect(s.A).toBeNull();
    expect(s.B).toBeNull();
    expect(usedFrames(s.refs)).toBe(0);
  });

  it('zero-fill-on-demand allocates a frame without copying', () => {
    const s = last('A:R:4');
    expect(s.stats.zeroFills).toBe(1);
    expect(s.stats.faults).toBe(1);
    expect(s.A![4]).toMatchObject({ mapped: true, writable: true });
    expect(usedFrames(s.refs)).toBe(5);
  });

  it('exit releases frames only when the last user is gone', () => {
    const s = last('fork, exit B');
    expect(s.B).toBeNull();
    expect(s.refs.slice(0, 4)).toEqual([1, 1, 1, 1]);
    const t = last('fork, B:W:2, exit B');
    expect(t.refs[2]).toBe(1);
    expect(usedFrames(t.refs)).toBe(4); // B’s private copy was freed
  });

  it('reference counts always equal the number of page-table entries that map each frame', () => {
    const script = 'A:W:4, fork, B:W:2, A:W:3, B:R:4, B:W:5, exit A, B:W:3, A:W:2';
    for (const step of run(script)) {
      const counts = Array.from({ length: FRAMES }, () => 0);
      for (const t of [step.state.A, step.state.B])
        t?.forEach((e) => {
          if (e.mapped) counts[e.frame!]!++;
        });
      expect(step.state.refs).toEqual(counts);
    }
  });

  it('ignores impossible operations without throwing', () => {
    expect(() => run('B:W:1, exit B, fork, fork, exit A, fork, A:R:1')).not.toThrow();
    const s = last('B:W:1, fork, fork');
    expect(s.stats.eagerCopies).toBe(2); // the second fork was ignored
  });

  it('a second fork after the child exited counts the still-COW pages again', () => {
    const t = run('fork, exit B, fork');
    const forks = t.filter((x) => x.state.stage === 'fork');
    expect(forks[1]!.narration.params).toMatchObject({ shared: 4, cow: 2, code: 2 });
    expect(t.at(-1)!.state.stats.eagerCopies).toBe(4);
  });

  it('runs out of frames gracefully: the operation stops, counts stay consistent', () => {
    // 8 frames: A:R:4, A:R:5 use 2 more (6 used); B’s writes to pages 2 and 3 copy (8 used); page 4 has no room.
    const t = run('A:R:4, A:R:5, fork, B:W:2, B:W:3, B:W:4, A:R:1');
    expect(t.map((x) => x.state.stage)).toContain('oom');
    const s = t.at(-1)!.state;
    expect(usedFrames(s.refs)).toBe(FRAMES);
    for (const step of t) expect(step.state.refs.every((r) => r >= 0)).toBe(true);
    expect(s.stats.copies).toBe(2);
  });

  it('the child keeps running after the parent exits and a new fork is ignored', () => {
    const s = last('fork, exit A, B:W:2, fork');
    expect(s.A).toBeNull();
    expect(s.B![2]).toMatchObject({ writable: true });
  });

  it('normalizes garbage and parses/formats scripts', () => {
    const n = normalize({
      ops: Array.from({ length: 40 }, () => ({
        kind: 'access',
        pid: 'Z',
        write: 1,
        page: 99,
      })) as never,
    });
    expect(n.ops).toHaveLength(MAX_OPS);
    expect(n.ops[0]).toEqual({ kind: 'access', pid: 'A', write: true, page: PAGES - 1 });
    expect(() => simulate(undefined as never)).not.toThrow();
    const ops = parseOps('Fork, exit b, a:w:2, B R 3, junk');
    expect(formatOps(ops)).toBe('fork, exit B, A:W:2, B:R:3');
  });

  it('snapshots are frozen so earlier steps cannot change', () => {
    for (const step of run('fork, B:W:2, A:W:2')) {
      expect(Object.isFrozen(step.state)).toBe(true);
      expect(Object.isFrozen(step.state.refs)).toBe(true);
    }
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('only a real copy marks a frame as copy source; ignored ops and a failed copy highlight no copy code', () => {
    for (const p of PRESETS)
      for (const [i, st] of simulate(p.input).entries()) {
        // L-virtual-memory-33: the retried write no longer shows the copy arrow and source badge
        if (st.state.from !== null)
          expect(st.narration.key, `${p.id}#${i} ${st.narration.key}`).toBe('step.copy');
        if (st.narration.key.startsWith('step.ignore')) expect(st.marks, p.id).toEqual([]);
        if (st.narration.key === 'step.oom') expect(st.marks).not.toContain('copy');
      }
    const ignored = run('exit B, B:W:0');
    expect(ignored.slice(1).every((st) => (st.marks ?? []).length === 0)).toBe(true);
    expect(strings.en['step.oom']).not.toContain('write');
    expect(strings['zh-TW']['step.oom']).not.toContain('寫入');
  });

  // M-virtual-memory-20 / M-virtual-memory-21: every access lit the first line of page_fault(), and
  // the cow-fault step lit both of the handler's checks (also the reference count a SIGSEGV never reads)
  it('lights the MMU check for an access and only the handler lines that run', () => {
    const lines = code.code.split('\n');
    const lit = (marks: readonly string[] | undefined) =>
      (marks ?? []).flatMap((m) => code.marks[m] ?? []).map((n) => lines[n - 1]!);
    const fn = (n: number) => {
      for (let k = n - 1; k >= 0; k--) {
        const m = /^void (\w+)\(/.exec(lines[k]!);
        if (m) return m[1];
      }
      return '';
    };
    const seen = new Set<string>();
    for (const p of PRESETS)
      for (const st of simulate(p.input)) {
        const key = st.narration.key;
        seen.add(key);
        const where = (st.marks ?? []).flatMap((m) => code.marks[m] ?? []).map(fn);
        if (
          key === 'step.accessR' ||
          key === 'step.accessW' ||
          key === 'step.okR' ||
          key === 'step.okW'
        )
          expect(new Set(where), `${p.id} ${key}`).toEqual(new Set(['mmu_access']));
        if (key === 'step.cowFault') {
          expect(
            lit(st.marks).some((l) => l.includes('!pte->cow')),
            p.id,
          ).toBe(true);
          expect(
            lit(st.marks).some((l) => l.includes('frame_ref[pte->frame] > 1')),
            p.id,
          ).toBe(false);
        }
        if (key === 'step.copy' || key === 'step.reuse')
          expect(
            lit(st.marks).some((l) => l.includes('frame_ref[pte->frame] > 1')),
            p.id,
          ).toBe(true);
        if (key === 'step.segv')
          expect(
            lit(st.marks).some((l) => l.includes('frame_ref')),
            p.id,
          ).toBe(false);
      }
    for (const k of ['step.okR', 'step.cowFault', 'step.copy', 'step.segv'])
      expect(seen).toContain(k);
  });

  it('Fix16 L-U16-06: Predict asks nothing when the fault runs out of frames', () => {
    for (const ops of [
      'A:W:4, A:W:5, fork, A:W:2, A:W:3, B:W:2, B:W:4',
      'A:W:4, fork, A:W:2, A:W:3, A:W:4, B:R:5',
    ]) {
      const t = run(ops);
      const oom = t.findIndex((x) => x.state.stage === 'oom');
      expect(oom, ops).toBeGreaterThan(0);
      expect(predictAnswer(t, oom - 1)).toBeNull();
    }
  });
});

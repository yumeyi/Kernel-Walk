import { describe, expect, it } from 'vitest';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import { code } from './code';
import {
  LIMITS,
  MAX_OPS,
  MEM,
  OS_END,
  Q_START,
  formatOps,
  normalize,
  parseOps,
  simulate,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (base: number, limit: number, ops: string) =>
  simulate({ base, limit, ops: parseOps(ops) });
const last = (base: number, limit: number, ops: string) => run(base, limit, ops).at(-1)!.state;

describe('base and limit translation', () => {
  it('adds the base to a legal logical address', () => {
    const t = run(300, 200, '150');
    expect(t.find((x) => x.state.stage === 'ok')!.state.physical).toBe(450);
  });

  it('the last legal address is limit − 1; limit itself traps', () => {
    const s = last(300, 200, '199, 200');
    expect(s.ok).toBe(1);
    expect(s.traps).toBe(1);
  });

  it('a trap never produces a physical address', () => {
    for (const x of run(300, 200, '5000'))
      if (x.state.stage === 'trap') expect(x.state.physical).toBeNull();
  });

  it('a trap records where the access would have landed, and only on the trap step', () => {
    const t = run(650, 250, '249, 250');
    const trap = t.find((x) => x.state.stage === 'trap')!;
    expect(trap.state.attempted).toBe(900); // first byte of Q
    for (const x of t) if (x.state.stage !== 'trap') expect(x.state.attempted).toBeNull();
  });

  it('moving the process changes the physical image of the same logical address', () => {
    const t = run(300, 200, '50, base 600, 50');
    const phys = t.filter((x) => x.state.stage === 'ok').map((x) => x.state.physical);
    expect(phys).toEqual([350, 650]);
    expect(t.at(-1)!.state.moves).toBe(1);
  });

  it('a move to the current base is ignored', () => {
    expect(run(300, 200, 'base 300').map((x) => x.state.stage)).toContain('ignored');
  });

  it('physical addresses of legal accesses never leave P’s region (never touch OS or Q)', () => {
    for (let base = OS_END; base < Q_START; base += 97)
      for (const limit of [1, 50, 800]) {
        const t = simulate({
          base,
          limit,
          ops: parseOps('0, 1, 49, 799, 800, 2000, base 100, 0, base 899, 0'),
        });
        for (const x of t) {
          if (x.state.physical === null) continue;
          expect(x.state.physical).toBeGreaterThanOrEqual(OS_END);
          expect(x.state.physical).toBeLessThan(Q_START);
        }
      }
  });

  it('keeps the region inside the user area for any input', () => {
    const n = normalize({ base: 10_000, limit: 10_000, ops: [] });
    expect(n.base).toBeGreaterThanOrEqual(LIMITS.base[0]);
    expect(n.base + n.limit).toBeLessThanOrEqual(Q_START);
    expect(() =>
      simulate({ base: NaN, limit: NaN, ops: [{ kind: 'access', addr: NaN }, null as never] }),
    ).not.toThrow();
    expect(MEM).toBe(1000);
  });

  it('emits issue → check → relocate for a legal access and issue → check → trap otherwise', () => {
    const marks = (ops: string) =>
      run(300, 200, ops)
        .slice(1, -1)
        .map((x) => x.marks![0]);
    expect(marks('5')).toEqual(['issue', 'check', 'relocate']);
    expect(marks('500')).toEqual(['issue', 'check', 'trap']);
    expect(run(300, 200, '5')[0]!.narration.params).toMatchObject({ end: 499 });
  });

  it('clamps a move so P never overlaps Q, and ignores a move that clamps to the current base', () => {
    const n = normalize({ base: 300, limit: 200, ops: parseOps('base 899') });
    expect(n.ops[0]).toEqual({ kind: 'move', base: 700 });
    expect(last(700, 200, 'base 899').moves).toBe(0);
  });

  it('survives the worst case and never mutates earlier snapshots', () => {
    const ops = Array(MAX_OPS).fill('2000').join(',');
    const t = run(899, 800, ops);
    const first = JSON.stringify(t[1]!.state);
    expect(t.at(-1)!.state.traps).toBe(MAX_OPS);
    expect(JSON.stringify(t[1]!.state)).toBe(first);
    expect(Object.isFrozen(t[1]!.state)).toBe(true);
  });

  it('caps operations and round-trips text', () => {
    expect(
      normalize({ base: 300, limit: 200, ops: Array(40).fill({ kind: 'access', addr: 1 }) }).ops,
    ).toHaveLength(MAX_OPS);
    expect(formatOps(parseOps('0, base 600, 12'))).toBe('0, base 600, 12');
  });

  it('every preset emits valid strings keys and code marks', () => {
    for (const p of PRESETS)
      for (const s of simulate(p.input)) {
        expect(strings.en).toHaveProperty(s.narration.key);
        for (const m of s.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('moving a 1-unit process says “1 unit”', () => {
    const st = run(300, 1, 'move 500').find((x) => x.narration.key.startsWith('step.move'))!;
    expect(st.narration.key).toBe('step.moveOne');
  });

  // L-memory-basics-08: zh said “16 steps” (a run has up to 3 player steps per operation) and the
  // two languages did not say the same
  it('the conventions count operations, not steps, and agree across languages', () => {
    expect(conventionsZh).toContain('16 個操作');
    expect(conventionsZh).not.toMatch(/16 步/);
    expect(conventionsEn).toContain('16 operations');
    expect(conventionsEn).toMatch(/unsigned/);
    expect(conventionsEn).toMatch(/traps at once/);
  });
});

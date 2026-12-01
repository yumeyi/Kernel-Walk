import { describe, expect, it } from 'vitest';
import {
  chain,
  explore,
  initialState,
  LIMITS,
  NULL_TEXT,
  MODES,
  opAt,
  PROGRAMS,
  simulate,
  type Action,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const rep = (thread: 0 | 1, n: number): Action[] => Array.from({ length: n }, () => ({ thread }));

describe('lock-free stack engine', () => {
  it('sequential operations behave like a stack', () => {
    const t = simulate(rep(1, 8), 'plain'); // T2 pops A and B
    const s = t.at(-1)!.state;
    expect(chain(s)).toEqual(['C']);
    expect(s.corrupt).toBeNull();
    expect(chain(initialState('plain'))).toEqual(['A', 'B', 'C']);
    const full = simulate(rep(1, 12), 'plain').at(-1)!.state; // ... then pushes A again: A → C
    expect(chain(full)).toEqual(['A', 'C']);
  });

  it('ABA: the stale CAS succeeds and the head becomes a freed node', () => {
    const p = PRESETS.find((x) => x.id === 'aba')!;
    const t = simulate(p.actions, p.mode);
    const last = t.at(-1)!;
    expect(last.state.corrupt).toBe('dangling');
    expect(last.state.head.ptr).toBe('B');
    expect(last.state.heap.B!.freed).toBe(true);
    expect(last.narration.key).toBe('n.casAbaDangling');
  });

  it('with a version tag the same schedule makes the CAS fail and the retry is correct', () => {
    const p = PRESETS.find((x) => x.id === 'tagged')!;
    const s = simulate(p.actions, p.mode).at(-1)!.state;
    expect(s.corrupt).toBeNull();
    expect(s.casFailures).toBe(1);
    expect(chain(s)).toEqual(['C']); // A was popped by T1's retry: A → C becomes C
    expect(s.heap.A!.freed).toBe(true);
  });

  it('exhaustive: plain CAS can be corrupted, tagged CAS never', () => {
    const plain = explore('plain');
    const tagged = explore('tagged');
    expect(plain.corruption).toBe(true);
    expect(plain.truncated).toBe(false);
    expect(tagged.corruption).toBe(false);
    expect(tagged.completes).toBe(true);
    expect(plain.completes).toBe(true);
  });

  it('the counterexample from the explorer replays into a corruption', () => {
    const path = explore('plain').corruptionPath!;
    expect(simulate(path, 'plain').at(-1)!.state.corrupt).not.toBeNull();
  });

  it('presets reproduce their documented outcome', () => {
    for (const p of PRESETS) {
      expect(simulate(p.actions, p.mode).at(-1)!.state.corrupt !== null, p.id).toBe(p.corrupt);
    }
  });

  it('never throws; respects LIMITS; finished threads ignore steps', () => {
    const wild: Action[] = Array.from({ length: 300 }, (_, i) => ({
      thread: (i % 3 === 0 ? 1 : 0) as 0 | 1,
    }));
    for (const m of MODES) expect(simulate(wild, m)).toHaveLength(LIMITS.maxActions + 1);
    const done = simulate(rep(0, 20), 'plain').at(-1)!;
    expect(done.narration.key).toBe('n.done');
    expect(opAt(done.state, 0)).toBeUndefined();
  });

  it('valid strings; every instruction has a marked source line', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const step of simulate(p.actions, p.mode)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
    PROGRAMS.forEach((ops, t) =>
      ops.forEach((_, i) => expect(code.marks[`t${t + 1}-${i}`], `t${t + 1}-${i}`).toBeDefined()),
    );
  });

  // L-synchronization-34: narration said null, the stage ∅ and the code NULL
  it('writes a null pointer as NULL, like the code', () => {
    // T2 runs k steps first (popping A and B), then T1 pops what is left
    const t = (thread: 0 | 1, n: number) => Array.from({ length: n }, () => ({ thread }));
    const schedules = [
      ...PRESETS.map((p) => p.actions),
      ...Array.from({ length: 20 }, (_, k) => [...t(1, k), ...t(0, 10)]),
    ];
    const params = schedules.flatMap((a) =>
      simulate(a, 'plain').flatMap((s) => Object.values(s.narration.params ?? {})),
    );
    expect(params).toContain('NULL');
    expect(params).not.toContain('null');
    expect(NULL_TEXT).toBe('NULL');
  });

  // S-synchronization-12: a harmless ABA used to get the same "the stack changed completely" text
  it('tells a harmless ABA from a harmful one', () => {
    const acts = (...ts: (0 | 1)[]) => ts.map((thread) => ({ thread }));
    // T1 reads head = A; T2 pops A, pops B and pushes A back (A->next = C); then T1 reads A->next
    const late = simulate(acts(0, ...Array<1>(12).fill(1), 0, 0, 0), 'plain');
    const end = late.at(-1)!;
    expect(end.narration.key).toBe('n.casAbaBenign');
    expect(end.narration.params).toMatchObject({ old: 'A', next: 'C' });
    expect(end.state.corrupt).toBeNull();
    expect(chain(end.state)).toEqual(['C']);
    // tagged: the same schedule makes the CAS fail
    expect(
      simulate(acts(0, ...Array<1>(12).fill(1), 0, 0, 0), 'tagged').at(-1)!.narration.key,
    ).toBe('n.casFail');
  });
});

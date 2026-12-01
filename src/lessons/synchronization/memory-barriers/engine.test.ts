import { describe, expect, it } from 'vitest';
import {
  bufferOnlyOutcomes,
  explore,
  LIMITS,
  MODELS,
  SCENARIOS,
  programs,
  simulate,
  type Action,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const labels = (sc: 'sb' | 'mp' | 'peterson', model: 'sc' | 'tso', fence: boolean) =>
  explore(sc, model, fence).outcomes.map((o) => o.label);

describe('memory-model engine', () => {
  it('store buffering: 0/0 is possible with store buffers, impossible under SC and with mfence', () => {
    const zero = 'r(T1) = 0, r(T2) = 0';
    expect(labels('sb', 'tso', false)).toContain(zero);
    expect(labels('sb', 'sc', false)).not.toContain(zero);
    expect(labels('sb', 'tso', true)).not.toContain(zero);
    expect(labels('sb', 'sc', false)).toHaveLength(3);
    expect(labels('sb', 'tso', false)).toHaveLength(4);
  });

  // S-synchronization-10: the per-result count was always 1; results the buffers add are tagged instead
  it('names the results that only store buffers make possible', () => {
    expect([...bufferOnlyOutcomes('sb', false)]).toEqual(['r(T1) = 0, r(T2) = 0']);
    expect(bufferOnlyOutcomes('sb', true).size).toBe(0);
    for (const f of [false, true]) expect(bufferOnlyOutcomes('mp', f).size).toBe(0);
  });

  it('message passing: x86 never shows flag=1 with stale data', () => {
    for (const model of MODELS) {
      expect(labels('mp', model, false)).not.toContain('r1 = 1, r2 = 0');
    }
  });

  it('Peterson breaks on store buffers and is repaired by a fence; it is correct under SC', () => {
    expect(explore('peterson', 'tso', false).violation).toBe(true);
    expect(explore('peterson', 'tso', true).violation).toBe(false);
    expect(explore('peterson', 'sc', false).violation).toBe(false);
    expect(explore('peterson', 'sc', true).violation).toBe(false);
    for (const f of [false, true]) expect(explore('peterson', 'tso', f).truncated).toBe(false);
  });

  it('the counterexample schedule replays into a violation', () => {
    const path = explore('peterson', 'tso', false).violationPath!;
    expect(simulate(path, 'peterson', 'tso', false).at(-1)!.state.violated).toBe(true);
  });

  it('store forwarding: a CPU sees its own buffered store, the other CPU does not', () => {
    const s = (thread: 0 | 1): Action => ({ kind: 'step', thread });
    const t = simulate([s(0), s(0)], 'sb', 'tso', false); // T1: x=1 (buffered), then r = y
    expect(t[1]!.state.buffers[0]).toEqual([{ addr: 'x', value: 1 }]);
    expect(t[1]!.state.mem.x).toBe(0);
    // T2 loads x before the drain: stale
    const u = simulate([s(0), s(1), s(1)], 'sb', 'tso', false);
    expect(u.at(-1)!.narration.key).toBe('n.loadStale');
    expect(u.at(-1)!.state.regs[1].r).toBe(0);
    // own-buffer forwarding
    const fwd = simulate([s(0), { kind: 'drain', thread: 0 }, s(1), s(1)], 'sb', 'tso', false);
    expect(fwd.at(-1)!.state.regs[1].r).toBe(1);
  });

  it('a fence cannot be executed while the buffer holds stores', () => {
    const t = simulate(
      [
        { kind: 'step', thread: 0 },
        { kind: 'step', thread: 0 },
      ],
      'sb',
      'tso',
      true,
    );
    expect(t.at(-1)!.narration.key).toBe('n.fenceBlocked');
    expect(t.at(-1)!.state.pc[0]).toBe(1);
  });

  it('presets reproduce their story', () => {
    const final = (id: string) => {
      const p = PRESETS.find((x) => x.id === id)!;
      return simulate(p.actions, p.scenario, p.model, p.fence).at(-1)!.state;
    };
    expect(final('sb').regs.map((r) => r.r)).toEqual([0, 0]);
    expect(final('sb-fence').regs.map((r) => r.r)).toEqual([1, 1]);
    expect(final('peterson').violated).toBe(true);
    expect(final('peterson-sc').violated).toBe(false);
  });

  it('never throws; respects LIMITS', () => {
    const wild: Action[] = Array.from({ length: 300 }, (_, i) => ({
      kind: i % 3 === 0 ? 'drain' : 'step',
      thread: (i % 2) as 0 | 1,
    }));
    for (const sc of SCENARIOS)
      for (const m of MODELS) {
        expect(simulate(wild, sc, m, true)).toHaveLength(LIMITS.maxActions + 1);
      }
  });

  it('valid strings; every instruction has a marked source line', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario, p.fence);
      for (const step of simulate(p.actions, p.scenario, p.model, p.fence)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
    for (const sc of SCENARIOS)
      for (const f of [false, true]) {
        const code = codeFor(sc, f);
        programs(sc, f).forEach((ops, t) =>
          ops.forEach((_, i) =>
            expect(code.marks[`t${t + 1}-${i}`], `${sc}/${f}:t${t + 1}-${i}`).toBeDefined(),
          ),
        );
      }
  });

  // S-synchronization-11: the jump narration used to say only "the jump is taken"
  it('says where each Peterson jump leads', () => {
    const s = (thread: 0 | 1): Action => ({ kind: 'step', thread });
    const keys = (acts: Action[], fence = false) =>
      simulate(acts, 'peterson', 'sc', fence).map((x) => x.narration.key);
    // T1 alone: flag, turn, load a = flag1 = 0, jump taken into the critical section
    expect(keys([s(0), s(0), s(0), s(0)]).at(-1)).toBe('n.jumpTakenCs');
    // T1 in, T2: flag, turn = 0, a = flag0 = 1 (not taken), b = turn = 0 (taken: wait)
    const both = [s(0), s(0), s(0), s(0), s(1), s(1), s(1), s(1), s(1), s(1)];
    expect(keys(both).slice(-5)).toEqual([
      'n.storeSc',
      'n.load',
      'n.jumpNotNext',
      'n.load',
      'n.jumpTakenWait',
    ]);
    // T1 leaves; T2 loops back, reads a = flag0 = 0 and enters
    expect(keys([...both, s(0), s(0), s(1), s(1)]).at(-1)).toBe('n.jumpTakenCs');
    // the turn test falls through into the critical section when turn is not j
    // (T2 first sets flag1 and turn = 0, then T1 sets flag0, turn = 1 and finds turn == 1 … T2 enters)
    const fallThrough = [s(1), s(1), s(0), s(0), s(1), s(1), s(1), s(1)];
    expect(keys(fallThrough).at(-1)).toBe('n.jumpNotCs');
    for (const fence of [false, true])
      expect(keys([s(0), s(0), s(0), s(0), s(0)], fence)).not.toContain('n.jumpNotNext');
  });
});

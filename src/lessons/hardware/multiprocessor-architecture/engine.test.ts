import { describe, expect, it } from 'vitest';
import { linesFor } from '@/engine/code';
import { code } from './code';
import { LIMITS, NUMA, averageLatency, coherent, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import quiz from './quiz';
import { strings } from './strings';

const r = (core: number): Action => ({ kind: 'read', core });
const w = (core: number): Action => ({ kind: 'write', core });
const last = (a: Action[]) => simulate(a).at(-1)!.state;

describe('MESI coherence', () => {
  it('a lone reader gets Exclusive and upgrades to Modified silently', () => {
    expect(last([r(0)]).states).toEqual(['E', 'I']);
    const s = last([r(0), w(0)]);
    expect(s.states).toEqual(['M', 'I']);
    expect(s.traffic).toBe(1); // only the initial BusRd
  });
  it('two readers end up Shared; a write invalidates the other copy', () => {
    expect(last([r(0), r(1)]).states).toEqual(['S', 'S']);
    const s = last([r(0), r(1), w(1)]);
    expect(s.states).toEqual(['I', 'M']);
    expect(s.data).toEqual([null, 1]);
  });
  it('reading a Modified line forces a write-back; memory is then up to date', () => {
    const s = last([w(0), r(1)]);
    expect(s.states).toEqual(['S', 'S']);
    expect(s.memory).toBe(1);
    expect(s.data).toEqual([1, 1]);
  });
  it('ping-pong writes cost bus traffic on every write; private writes cost none', () => {
    const pp = last([w(0), w(1), w(0), w(1)]);
    expect(pp.traffic).toBeGreaterThanOrEqual(4);
    const solo = last([w(0), w(0), w(0), w(0)]);
    expect(solo.traffic).toBe(1);
  });
  it('MESI invariants hold after every step of random action sequences', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let run = 0; run < 50; run++) {
      const acts: Action[] = Array.from({ length: 30 }, () => ({
        kind: rnd() < 0.5 ? 'read' : 'write',
        core: rnd() < 0.5 ? 0 : 1,
      }));
      for (const step of simulate(acts))
        expect(coherent(step.state), JSON.stringify(step.state)).toBe(true);
    }
  });
  it('respects LIMITS and tolerates malformed actions', () => {
    const many: Action[] = Array.from({ length: 200 }, (_, i) => (i % 2 ? w(i % 3) : r(i % 5)));
    expect(simulate(many)).toHaveLength(LIMITS.maxActions + 1);
    expect(
      coherent(
        last([
          { kind: 'read', core: 9 },
          { kind: 'bogus' as never, core: -1 },
        ]),
      ),
    ).toBe(true);
  });
  it('NUMA average latency interpolates between local and remote', () => {
    expect(averageLatency({ localFraction: 1 })).toBe(NUMA.local);
    expect(averageLatency({ localFraction: 0 })).toBe(NUMA.remote);
    expect(averageLatency({ localFraction: 0.5 })).toBe((NUMA.local + NUMA.remote) / 2);
    expect(averageLatency({ localFraction: NaN })).toBe(NUMA.remote);
    expect(averageLatency({ localFraction: 5 })).toBe(NUMA.local);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every write path highlights the store into the line (l->data = v)', () => {
    for (const a of [[w(0)], [r(0), w(0)], [r(0), r(1), w(1)], [w(0), w(1)], [r(0), w(0), w(0)]]) {
      const st = simulate(a).at(-1)!;
      expect(st.marks, st.narration.key).toContain('write-data');
    }
  });
  it('highlights the branch that picks Shared or Exclusive, and the state change of every write', () => {
    const marksOf = (a: Action[]) => simulate(a).at(-1)!.marks ?? [];
    expect(marksOf([r(0)])).toContain('read-excl');
    expect(marksOf([r(0)])).not.toContain('read-shared');
    for (const seq of [
      [r(0), r(1)],
      [w(0), r(1)],
    ]) {
      expect(marksOf(seq)).toContain('read-shared');
      expect(marksOf(seq)).not.toContain('read-excl');
    }
    const stateLine = code.code.split('\n').findIndex((l) => l.includes('l->state = MODIFIED')) + 1;
    for (const seq of [[r(0), w(0)], [w(0)], [r(0), r(1), w(0)], [w(0), w(0)]])
      expect(linesFor(code, marksOf(seq))).toContain(stateLine);
  });
  it('quiz 1 (writing a Shared line) opens a preset that does it', () => {
    const q = quiz[0]!;
    const preset = PRESETS.find((p) => p.id === q.tryIt?.preset)!;
    const keys = simulate(preset.actions).map((s) => s.narration.key);
    expect(keys).toContain('write.hitS');
  });
});

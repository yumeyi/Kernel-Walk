import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, allPids, inMemory, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const k = (kind: Exclude<Action['kind'], 'io' | 'ioDone'>): Action => ({ kind }) as Action;
const run = (a: Action[]) => simulate(a).at(-1)!;

describe('scheduling queues', () => {
  it('the long-term scheduler never lets more than the memory limit into memory', () => {
    const t = run([
      k('submit'),
      k('submit'),
      k('submit'),
      k('submit'),
      k('admit'),
      k('admit'),
      k('admit'),
      k('admit'),
    ]);
    expect(t.state.ready).toEqual([1, 2, 3]);
    expect(t.state.jobs).toEqual([4]);
    expect(t.narration.key).toBe('no.memoryFull');
    expect(inMemory(t.state)).toBe(LIMITS.memory);
  });
  it('a swap-out frees a slot, and swap-in needs a free slot again', () => {
    const base: Action[] = [
      k('submit'),
      k('submit'),
      k('submit'),
      k('submit'),
      k('admit'),
      k('admit'),
      k('admit'),
    ];
    const swapped = run([...base, k('swapOut'), k('admit')]).state;
    expect(swapped.swapped).toEqual([3]);
    expect(swapped.ready).toEqual([1, 2, 4]);
    expect(run([...base, k('swapOut'), k('admit'), k('swapIn')]).narration.key).toBe(
      'no.memoryFull',
    );
    expect(
      run([...base, k('swapOut'), k('admit'), k('dispatch'), k('exit'), k('swapIn')]).state.swapped,
    ).toEqual([]);
  });
  it('a process returns from a device queue to the READY queue, never straight to the CPU; queues are FIFO', () => {
    const t = run([
      k('submit'),
      k('submit'),
      k('admit'),
      k('admit'),
      k('dispatch'),
      { kind: 'io', device: 'disk' },
      k('dispatch'),
      { kind: 'ioDone', device: 'disk' },
    ]);
    expect(t.state.running).toBe(2);
    expect(t.state.ready).toEqual([1]);
    expect(t.state.devices.disk).toEqual([]);
  });
  it('invalid operations are refused without changing the state', () => {
    for (const [a, key] of [
      [[k('admit')], 'no.noJobs'],
      [[k('dispatch')], 'no.noReady'],
      [[k('timeout')], 'no.cpuIdle'],
      [[{ kind: 'ioDone', device: 'net' } as Action], 'no.deviceEmpty.net'],
      [[k('swapOut')], 'no.nothingToSwap'],
      [[k('swapIn')], 'no.nothingSwapped'],
    ] as [Action[], string][]) {
      const t = run(a);
      expect(t.narration.key).toBe(key);
      expect(allPids(t.state)).toEqual([]);
    }
  });
  it('every process is always in exactly one place, under any action sequence', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const kinds: Action[] = [
      k('submit'),
      k('admit'),
      k('dispatch'),
      k('timeout'),
      { kind: 'io', device: 'disk' },
      { kind: 'io', device: 'net' },
      { kind: 'ioDone', device: 'disk' },
      { kind: 'ioDone', device: 'net' },
      k('swapOut'),
      k('swapIn'),
      k('exit'),
    ];
    for (let r = 0; r < 40; r++) {
      const acts = Array.from(
        { length: LIMITS.maxActions + 20 },
        () => kinds[Math.floor(rnd() * kinds.length)]!,
      );
      for (const step of simulate(acts)) {
        const all = allPids(step.state);
        expect(new Set(all).size).toBe(all.length);
        expect(all).toEqual(Array.from({ length: step.state.nextPid - 1 }, (_, i) => i + 1));
        expect(inMemory(step.state)).toBeLessThanOrEqual(LIMITS.memory);
      }
    }
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
});

describe('scheduling-queues Fix16 L-U03-V-02', () => {
  it('a refused request lights the guard of its handler', () => {
    const kinds: Action[] = [
      { kind: 'submit' },
      { kind: 'admit' },
      { kind: 'dispatch' },
      { kind: 'timeout' },
      { kind: 'io', device: 'disk' },
      { kind: 'ioDone', device: 'disk' },
      { kind: 'exit' },
      { kind: 'swapOut' },
      { kind: 'swapIn' },
    ];
    // on an empty system every request but submit is refused
    for (const a of kinds.slice(1)) {
      const st = simulate([a]).at(-1)!;
      expect(st.narration.key, a.kind).toMatch(/^no\./);
      expect(st.marks, a.kind).toEqual([`${a.kind}-no`]);
      const line = code.code.split('\n')[code.marks[`${a.kind}-no`]![0]! - 1]!;
      expect(line, a.kind).toContain('return;');
    }
    // the job-pool cap is an interface limit: it lights the comment that says so
    const full = simulate(Array.from({ length: 9 }, () => ({ kind: 'submit' }) as Action)).at(-1)!;
    expect(full.narration.key).toBe('no.jobsFull');
    expect(full.marks).toEqual(['submit-no']);
  });
});

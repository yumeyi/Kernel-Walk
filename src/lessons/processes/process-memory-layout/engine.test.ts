import { describe, expect, it } from 'vitest';
import { codeFor } from './code';
import { ADDR, ORDER_LOW_TO_HIGH, REGIONS, SCENARIOS, simulate } from './engine';
import { strings } from './strings';

describe('process memory layout', () => {
  const trace = simulate();
  it('globals are placed at load time: initialized in data, zero in bss; nothing is on the heap yet', () => {
    const loaded = trace.find((s) => s.narration.key === 'step.load')!.state;
    expect(loaded.data.map((g) => g.name)).toEqual(['g_init', 'msg']);
    expect(loaded.bss.map((g) => g.name)).toEqual(['g_zero', 's_counter']);
    expect(loaded.bss.every((g) => g.value === '0')).toBe(true);
    expect(loaded.heap).toHaveLength(0);
    expect(trace[0]!.state.loaded).toBe(false);
  });
  it('the stack grows on a call and shrinks on return; frames hold local variables', () => {
    const depth = trace.map((s) => s.state.stack.length);
    expect(Math.max(...depth)).toBe(2);
    const call = trace.find((s) => s.narration.key === 'step.call')!.state;
    expect(call.stack.map((f) => f.fn)).toEqual(['main', 'square']);
    expect(trace.find((s) => s.narration.key === 'step.ret')!.state.stack).toHaveLength(1);
    expect(trace.at(-1)!.state.stack).toHaveLength(0);
  });
  it('malloc puts a block on the heap and its address in the pointer on the stack; free keeps the old pointer', () => {
    const m = trace.find((s) => s.narration.key === 'step.malloc')!.state;
    expect(m.heap[0]!.live).toBe(true);
    expect(m.stack[0]!.vars.find((v) => v.name === 'p')!.value).toBe(m.heap[0]!.addr);
    const f = trace.find((s) => s.narration.key === 'step.free')!.state;
    expect(f.heap[0]!.live).toBe(false);
    expect(f.stack[0]!.vars.find((v) => v.name === 'p')!.value).toBe(m.heap[0]!.addr); // dangling pointer
  });
  it('the heap block is written exactly once, with square(5) = 25', () => {
    const writes = trace.filter(
      (s, i) =>
        i > 0 &&
        s.state.heap[0]?.content !== trace[i - 1]!.state.heap[0]?.content &&
        s.state.heap[0]?.content !== '?',
    );
    expect(writes).toHaveLength(1);
    expect(writes[0]!.state.heap[0]!.content).toBe('25');
  });
  it('the leaking version never frees: the block stays live until the process ends, and the OS then reclaims it', () => {
    const leak = simulate('leak');
    expect(leak.some((s) => s.narration.key === 'step.free')).toBe(false);
    expect(leak.find((s) => s.narration.key === 'step.leak')!.state.heap[0]!.live).toBe(true);
    expect(leak.at(-1)!.state.heap).toHaveLength(0);
  });
  it('the load step highlights every global it places (g_init, g_zero, s_counter, msg)', () => {
    for (const sc of SCENARIOS) {
      const c = codeFor(sc);
      const lines = c.code.split('\n');
      const marked = c.marks.globals!.map((n) => lines[n - 1]!).join('\n');
      for (const name of ['g_init', 'g_zero', 's_counter', 'msg'])
        expect(marked, sc).toContain(name);
    }
  });
  it('addresses look like one x86-64 process: the stack is a 48-bit user address above the heap', () => {
    expect(ADDR.stack).toMatch(/^0x7ff[0-9a-f]{9}$/);
    expect(parseInt(ADDR.stack, 16)).toBeGreaterThan(parseInt(ADDR.heap, 16) * 1024);
  });
  it('regions are listed high to low and every step emits valid strings keys and code marks', () => {
    expect([...REGIONS].reverse()).toEqual(ORDER_LOW_TO_HIGH);
    const keys = new Set(Object.keys(strings.en));
    for (const sc of SCENARIOS)
      for (const step of simulate(sc)) {
        expect(keys.has(step.narration.key)).toBe(true);
        for (const m of step.marks ?? []) expect(codeFor(sc).marks[m], m).toBeDefined();
      }
    for (const r of REGIONS)
      expect(keys.has(`region.${r}`) && keys.has(`region.${r}.note`)).toBe(true);
  });
});

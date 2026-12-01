import { describe, expect, it } from 'vitest';
import { code } from './code';
import { SCENARIOS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { unusedMarks } from '@/lessons/_testMarks';

describe('system organization', () => {
  it('programmed I/O ends with all data copied by the CPU; DMA never makes the CPU busy during the transfer', () => {
    const dev = simulate('device');
    expect(dev.at(-1)!.state.memory).toBe(4);
    const copying = dev.filter((s) => s.narration.key.startsWith('device.copy'));
    expect(copying.every((s) => s.state.active.includes('cpu') && !s.state.cpuFree)).toBe(true);
    const dma = simulate('dma');
    const moves = dma.filter((s) => s.narration.key.startsWith('dma.move'));
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((s) => !s.state.active.includes('cpu') && s.state.cpuFree)).toBe(true);
    expect(dma.at(-1)!.state.memory).toBe(4);
  });
  it('DMA raises exactly one interrupt, at the end', () => {
    const irqs = simulate('dma').filter((s) => s.state.irq);
    expect(irqs).toHaveLength(1);
    expect(irqs[0]!.narration.key).toBe('dma.irq');
  });
  it('buffer and memory fill levels never decrease and stay within 0–4', () => {
    for (const sc of SCENARIOS) {
      let b = 0;
      let m = 0;
      for (const s of simulate(sc)) {
        expect(s.state.buffer).toBeGreaterThanOrEqual(b);
        expect(s.state.memory).toBeGreaterThanOrEqual(m);
        expect(s.state.buffer).toBeLessThanOrEqual(4);
        expect(s.state.memory).toBeLessThanOrEqual(4);
        b = s.state.buffer;
        m = s.state.memory;
      }
    }
  });
  it('every step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('the DMA path has its own marks, and every mark is reached', () => {
    const dma = simulate('dma').flatMap((s) => s.marks ?? []);
    for (const m of ['cmd', 'other', 'irq', 'copy']) expect(dma).not.toContain(m);
    expect(
      unusedMarks(
        code,
        SCENARIOS.map((sc) => simulate(sc)),
      ),
    ).toEqual([]);
  });
  it('moving data into RAM is the transfer phase in both I/O scenarios', () => {
    for (const sc of ['device', 'dma'] as const)
      for (const s of simulate(sc))
        if (s.state.moving === 'data' && s.state.active.includes('mem'))
          expect(s.state.phase, `${sc} ${s.narration.key}`).toBe('transfer');
  });
  it('the CPU is never shown free while it runs an interrupt handler line', () => {
    const handler = new Set(['irq', 'copy', 'dma-irq', 'dma-done']);
    for (const sc of SCENARIOS)
      for (const s of simulate(sc))
        if (s.marks?.some((m) => handler.has(m)))
          expect(s.state.cpuFree, `${sc} ${s.narration.key}`).toBe(false);
  });
});

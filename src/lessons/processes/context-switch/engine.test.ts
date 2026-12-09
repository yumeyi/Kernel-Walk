import { describe, expect, it } from 'vitest';
import { code } from './code';
import { COST_US, PHASES, SCENARIOS, directCostText, directCostUs, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('context switch', () => {
  it('the old registers end up in the old PCB and the new PCB’s registers end up in the CPU', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const before = t[0]!.state.cpu;
      const target = t[0]!.state.pcb[1]!;
      const end = t.at(-1)!.state;
      expect(end.pcb[0]).toEqual(before);
      expect(end.cpu).toEqual(target);
      expect(end.pcb[1]).toBeNull(); // live state is in the CPU, not in the PCB
      expect(end.on).toBe(1);
      expect(end.kernel).toBe(false);
    }
  });
  it('the old context is saved before the new one is loaded (nothing is lost)', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const saved = t.findIndex((s) => s.narration.key === 'step.saveRegs');
      const loaded = t.findIndex((s) => s.narration.key === 'step.loadRegs');
      expect(saved).toBeGreaterThan(0);
      expect(loaded).toBeGreaterThan(saved);
    }
  });
  it('a process switch changes the page-table base and flushes the TLB; a thread switch does not', () => {
    const proc = simulate('timer').at(-1)!.state;
    expect(proc.cpu.cr3).toBe('0xB000');
    expect(proc.tlbFlushed).toBe(true);
    const thread = simulate('thread').at(-1)!.state;
    expect(thread.cpu.cr3).toBe('0xA000');
    expect(thread.tlbFlushed).toBe(false);
    expect(directCostUs('thread')).toBeLessThan(directCostUs('timer'));
  });
  it('overhead is in microseconds and equals the sum of the step costs; a blocking read marks the old process waiting', () => {
    expect(directCostUs('timer')).toBe(
      Math.round((COST_US.save + COST_US.schedule + COST_US.mm + COST_US.load) * 10) / 10,
    );
    expect(directCostUs('timer')).toBeLessThan(10);
    expect(simulate('io').find((s) => s.narration.key === 'step.saveRegs')!.state.state[0]).toBe(
      'waiting',
    );
    expect(simulate('timer').find((s) => s.narration.key === 'step.saveRegs')!.state.state[0]).toBe(
      'ready',
    );
  });
  it('phases advance monotonically and every step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const t = simulate(p.id);
      const idx = t.map((s) => (s.state.phase ? PHASES.indexOf(s.state.phase) : -1));
      const rest = idx.slice(1);
      expect([...rest].sort((x, y) => x - y)).toEqual(rest);
      for (const step of t) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
});

describe('context-switch Fix16', () => {
  it('the opening step is not a stage: phase null (the rail lights state.phase)', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      expect(t[0]!.state.phase, sc).toBeNull();
      expect(
        t.slice(1).every((s) => s.state.phase !== null),
        sc,
      ).toBe(true);
    }
  });
  it('L-U03-02: narration names the rail stage, not a step number the player does not show', () => {
    for (const lang of ['en', 'zh-TW'] as const)
      for (const [k, v] of Object.entries(strings[lang]))
        expect(v, `${lang} ${k}`).not.toMatch(/\bStep [0-9]|步驟 [0-9]/);
    expect(strings.en['step.saveRegs']).toMatch(new RegExp(`^${strings.en['phase.save']} — `));
    expect(strings['zh-TW']['step.saveRegs']).toMatch(
      new RegExp(`^${strings['zh-TW']['phase.save']}：`),
    );
    expect(strings.en['step.loadRegs']).toMatch(new RegExp(`^${strings.en['phase.load']} — `));
  });
  it('L-U03-02: the direct cost is shown with one decimal; the thread text has no page-table switch', () => {
    expect(directCostText('thread')).toBe('1.0');
    expect(directCostText('timer')).toBe(directCostUs('timer').toFixed(1));
    expect(strings.en['cost.direct.dThread']).not.toContain('switching the page-table base');
    expect(strings['zh-TW']['cost.direct.dThread']).not.toContain('切換 page table 基底：');
    // the thread scenario really skips the address-space switch
    expect(simulate('thread').some((s) => s.narration.key === 'step.switchMm')).toBe(false);
  });
});

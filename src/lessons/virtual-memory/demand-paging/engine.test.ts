import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  CONFIGS,
  FRAMES,
  PHASES,
  SCENARIOS,
  simulate,
  simulateConfig,
  type ScenarioId,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (id: ScenarioId) => simulate(id);
const last = (id: ScenarioId) => run(id).at(-1)!.state;

describe('demand paging', () => {
  it('free frame: one fault, one disk read, no write, the page ends up in the free frame', () => {
    const s = last('free-frame');
    expect(s.faults).toBe(1);
    expect(s.diskReads).toBe(1);
    expect(s.diskWrites).toBe(0);
    expect(s.pages[3]).toEqual({ valid: true, frame: 2, legal: true });
    expect(s.frames[2]?.page).toBe(3);
  });

  it('memory full: the oldest page is the victim, a dirty victim is written back first', () => {
    const t = run('victim');
    const phases = t.map((x) => x.state.phase);
    expect(phases.indexOf('writeback')).toBeGreaterThan(phases.indexOf('frame'));
    expect(phases.indexOf('writeback')).toBeLessThan(phases.indexOf('read'));
    const s = t.at(-1)!.state;
    expect(s.diskWrites).toBe(1);
    expect(s.diskReads).toBe(1);
    expect(s.pages[0]!.valid).toBe(false); // victim lost its frame
    expect(s.pages[4]).toEqual({ valid: true, frame: 0, legal: true });
  });

  it('a clean victim skips the write-back', () => {
    const cfg = CONFIGS.victim;
    const clean = {
      ...cfg,
      frames: cfg.frames.map((f) => (f ? { ...f, dirty: false } : f)),
    };
    const s = simulateConfig(clean).at(-1)!.state;
    expect(s.diskWrites).toBe(0);
    expect(s.diskReads).toBe(1);
  });

  it('the process waits for the write-back and the read, then is ready, then runs again', () => {
    const t = simulate('victim');
    const pcb = t.map((x) => `${x.state.phase}:${x.state.pcb}`);
    expect(pcb).toContain('writeback:blocked');
    expect(pcb).toContain('read:ready'); // readDone: the disk interrupt made it ready
    expect(pcb).toContain('update:ready');
    expect(t.at(-1)!.state.pcb).toBe('running');
  });

  it('illegal reference terminates the process without touching the disk or the frames', () => {
    const s = last('illegal');
    expect(s.pcb).toBe('terminated');
    expect(s.phase).toBe('terminate');
    expect(s.diskReads).toBe(0);
    expect(s.frames).toEqual(CONFIGS.illegal.frames);
  });

  it('pure demand paging: three faults for four references, the last one hits', () => {
    const s = last('pure');
    expect(s.faults).toBe(3);
    expect(s.diskReads).toBe(3);
    expect(s.frames.filter(Boolean)).toHaveLength(3);
    expect(s.frames.find((f) => f?.page === 5)?.dirty).toBe(true); // the write set the dirty bit
  });

  it('never uses more frames than exist and earlier snapshots are not mutated', () => {
    for (const id of SCENARIOS) {
      const t = run(id);
      // Every snapshot is frozen by the engine, so a later step cannot have changed an earlier one.
      for (const step of t) {
        expect(Object.isFrozen(step.state)).toBe(true);
        expect(Object.isFrozen(step.state.frames)).toBe(true);
        expect(step.state.frames).toHaveLength(FRAMES);
      }
      expect(Object.isFrozen(CONFIGS)).toBe(true);
    }
  });

  it('every scenario emits valid phases, string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const step of simulate(p.id)) {
        expect(PHASES).toContain(step.state.phase);
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
});

describe('Fix16 demand-paging', () => {
  it('L-U16-02: the read start and the read completion light their own lines', () => {
    const lines = (m: string) => code.marks[m]!;
    for (const id of SCENARIOS) {
      for (const s of simulate(id)) {
        if (s.narration.key === 'step.readStart') expect(s.marks).toEqual(['read-start']);
        if (s.narration.key === 'step.readDone') expect(s.marks).toEqual(['read-done']);
      }
    }
    expect(Math.max(...lines('read-start'))).toBeLessThan(Math.min(...lines('read-done')));
    expect(code.code.split('\n')[lines('read-done')[0]! - 1]).toMatch(/read is complete/);
  });
});

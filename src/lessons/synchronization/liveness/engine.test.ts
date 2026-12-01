import { describe, expect, it } from 'vitest';
import { AGING_PERIOD, MAX_TICKS, SCENARIOS, TASKS, metrics, simulate } from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('liveness engine', () => {
  it('priority inversion: M runs while H waits for L; inheritance removes the delay', () => {
    const bad = metrics('inversion', simulate('inversion', false));
    expect(bad.finish).toEqual({ H: 12, M: 9, L: 13 });
    expect(bad.inversionTicks).toBe(6);
    const fixed = metrics('inversion', simulate('inversion', true));
    expect(fixed.finish).toEqual({ H: 6, M: 12, L: 13 });
    expect(fixed.inversionTicks).toBe(0);
    // M finishes before H without the fix: a lower-priority task overtakes the highest-priority one
    expect(bad.finish.M!).toBeLessThan(bad.finish.H!);
    expect(fixed.finish.H!).toBeLessThan(fixed.finish.M!);
  });

  // M-synchronization-20: the only number said 0 with inheritance although H was blocked 2 ticks
  it('reports how long H was blocked, and how much of it M ran', () => {
    const bad = metrics('inversion', simulate('inversion', false));
    const fixed = metrics('inversion', simulate('inversion', true));
    expect([bad.blockedTicks, bad.inversionTicks]).toEqual([8, 6]);
    expect([fixed.blockedTicks, fixed.inversionTicks]).toEqual([2, 0]);
  });

  // L-synchronization-30: ticks before a task arrives were labelled “not simulated yet”
  it('marks the ticks before a task arrives as absent, not as unsimulated', () => {
    const end = simulate('inversion', false).at(-1)!.state;
    const idxH = TASKS.inversion.findIndex((d) => d.name === 'H');
    const arrival = TASKS.inversion[idxH]!.arrival;
    expect(arrival).toBeGreaterThan(0);
    for (let k = 0; k < arrival; k++) expect(end.history[k]![idxH]).toBe('absent');
    expect(end.history.flat()).not.toContain('future');
  });

  // L-synchronization-32: blocking and unlocking ticks only lit the scheduler line
  it('lights mutex_lock’s block line and mutex_unlock on the ticks that do them', () => {
    for (const fix of [false, true]) {
      const t = simulate('inversion', fix);
      const code = codeFor('inversion');
      for (const s of t) {
        const keys = s.state.events.map((e) => e.key);
        expect(s.marks?.includes('lock-block'), `t=${s.state.t}`).toBe(keys.includes('ev.block'));
        expect(s.marks?.includes('unlock'), `t=${s.state.t}`).toBe(keys.includes('ev.unlock'));
        for (const m of s.marks ?? []) expect(code.marks[m], m).toBeDefined();
      }
      expect(t.some((s) => s.marks?.includes('unlock'))).toBe(true);
      expect(t.some((s) => s.marks?.includes('lock-block'))).toBe(true);
    }
  });

  it('inheritance gives the owner the blocked task’s priority and drops it on unlock', () => {
    const t = simulate('inversion', true);
    const idxL = TASKS.inversion.findIndex((d) => d.name === 'L');
    const during = t.find((s) => s.state.t === 4)!.state; // L runs with priority 3
    expect(during.priority[idxL]).toBe(3);
    expect(t.at(-1)!.state.priority[idxL]).toBe(1);
  });

  it('starvation: L starts only after all priority-2 work; aging lets it in earlier', () => {
    const bad = metrics('starvation', simulate('starvation', false));
    const aged = metrics('starvation', simulate('starvation', true));
    expect(bad.finish.L).toBe(15);
    expect(aged.finish.L!).toBeLessThan(bad.finish.L!);
    expect(aged.finish.L).toBe(11); // L gets in at tick 8 and keeps the CPU on ties
    // aging does not change the total work: the last task still ends at the same time
    expect(Math.max(...Object.values(aged.finish).map((v) => v ?? 0))).toBe(15);
    expect(AGING_PERIOD).toBe(4);
  });

  it('every task completes within MAX_TICKS and is never double-booked', () => {
    for (const id of SCENARIOS) {
      for (const fix of [false, true]) {
        const t = simulate(id, fix);
        const last = t.at(-1)!.state;
        expect(last.t).toBeLessThanOrEqual(MAX_TICKS);
        expect(last.finished.every((f) => f !== null)).toBe(true);
        for (const h of last.history)
          expect(h.filter((s) => s === 'run').length).toBeLessThanOrEqual(1);
        // work conservation: total running ticks equals the total CPU demand
        const demand = TASKS[id].reduce(
          (a, d) => a + d.ops.reduce((x, o) => x + (o.kind === 'run' ? o.ticks : 0), 0),
          0,
        );
        expect(last.history.flat().filter((s) => s === 'run').length).toBe(demand);
      }
    }
  });

  it('valid strings and code marks for every preset', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario);
      for (const step of simulate(p.scenario, p.fix)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const e of step.state.events) expect(keys.has(e.key), e.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
  it('Fix6: the inversion narration names only the tasks that actually take the lock', () => {
    const lockers = TASKS.inversion
      .filter((t) => t.ops.some((o) => o.kind === 'lock'))
      .map((t) => t.name);
    expect(lockers).toEqual(['H', 'L']);
    expect(strings.en['start.inversion']).toContain('H and L share one lock; M never touches it');
    expect(strings['zh-TW']['start.inversion']).toContain('H 與 L 共用一把鎖，M 完全不用它');
  });
});

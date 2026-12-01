import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  EVENTS,
  LIMITS,
  PROCS,
  STATES,
  TRANSITIONS,
  legalEvents,
  simulate,
  type Action,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const a = (event: Action['event'], proc = 0): Action => ({ event, proc });
const last = (acts: Action[]) => simulate(acts).at(-1)!;

describe('process states', () => {
  it('follows the classic lifecycle and finishes terminated', () => {
    const s = last([
      a('admit'),
      a('dispatch'),
      a('ioWait'),
      a('ioDone'),
      a('dispatch'),
      a('exit'),
    ]).state;
    expect(s.states[0]).toBe('terminated');
    expect(s.refused).toBe(0);
    expect(s.accepted).toBe(6);
  });
  it('I/O completion makes a process ready, never running', () => {
    const s = last([a('admit'), a('dispatch'), a('ioWait'), a('ioDone')]).state;
    expect(s.states[0]).toBe('ready');
  });
  it('only one process can run on one CPU', () => {
    const t = last([a('admit', 0), a('admit', 1), a('dispatch', 0), a('dispatch', 1)]);
    expect(t.narration.key).toBe('no.cpuBusy');
    expect(t.state.states).toEqual(['running', 'ready', 'new']);
    for (const step of simulate(PRESETS.flatMap((p) => p.actions)))
      expect(step.state.states.filter((x) => x === 'running').length).toBeLessThanOrEqual(1);
  });
  it('suspended states: waiting ↔ blocked-suspended, ready ↔ ready-suspended, and I/O completes while swapped out', () => {
    expect(last([a('admit'), a('dispatch'), a('ioWait'), a('swapOut')]).state.states[0]).toBe(
      'blockedSusp',
    );
    expect(last([a('admit'), a('swapOut')]).state.states[0]).toBe('readySusp');
    expect(
      last([a('admit'), a('dispatch'), a('ioWait'), a('swapOut'), a('ioDone')]).state.states[0],
    ).toBe('readySusp');
    expect(
      last([a('admit'), a('dispatch'), a('ioWait'), a('swapOut'), a('swapIn')]).state.states[0],
    ).toBe('waiting');
  });
  it('every illegal (event, state) pair is refused without changing the state and is counted', () => {
    for (const e of EVENTS)
      for (const st of STATES) {
        if (TRANSITIONS[e][st]) continue;
        // reach `st` first via a legal path, then try the illegal event
        const path: Record<string, Action[]> = {
          new: [],
          ready: [a('admit')],
          running: [a('admit'), a('dispatch')],
          waiting: [a('admit'), a('dispatch'), a('ioWait')],
          readySusp: [a('admit'), a('swapOut')],
          blockedSusp: [a('admit'), a('dispatch'), a('ioWait'), a('swapOut')],
          terminated: [a('admit'), a('dispatch'), a('exit')],
        };
        const before = last(path[st]!).state;
        const after = last([...path[st]!, a(e)]).state;
        expect(after.states, `${e} in ${st}`).toEqual(before.states);
        expect(after.refused).toBe(before.refused + 1);
        // the guard that refused it is highlighted, not the handler that would have run
        expect(last([...path[st]!, a(e)]).marks, `${e} in ${st}`).toEqual([`${e}-no`]);
        expect(code.marks[`${e}-no`], e).toBeDefined();
      }
  });
  it('a refused dispatch while another process runs highlights the dispatch guard', () => {
    const s = last([a('admit', 0), a('admit', 1), a('dispatch', 0), a('dispatch', 1)]);
    expect(s.narration.key).toBe('no.cpuBusy');
    expect(s.marks).toEqual(['dispatch-no']);
  });
  it('legalEvents agrees with the transition table and bad input never throws', () => {
    expect(legalEvents(last([a('admit')]).state, 0)).toEqual(['dispatch', 'swapOut']);
    const junk: Action[] = Array.from({ length: 200 }, (_, i) => ({
      event: EVENTS[i % EVENTS.length]!,
      proc: (i % 5) - 1,
    }));
    expect(simulate(junk)).toHaveLength(LIMITS.maxActions + 1);
    expect(PROCS.length).toBe(3);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    for (const e of EVENTS)
      expect(keys.has(`no.${e}`) && keys.has(`ok.${e}`) && keys.has(`event.${e}`)).toBe(true);
    for (const s of STATES) expect(keys.has(`state.${s}`)).toBe(true);
  });
});

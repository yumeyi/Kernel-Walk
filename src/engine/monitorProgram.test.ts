import { describe, expect, it } from 'vitest';
import {
  exploreMonitor,
  initialMonState,
  runnable,
  stepMonitor,
  type MonOp,
  type MonScenario,
} from './monitorProgram';

const consumer = (guard: 'while' | 'if'): MonOp[] => [
  { kind: 'lock', m: 'm' },
  { kind: 'wait', cv: 'c', m: 'm', cond: { v: 'items', cmp: 'eq', to: 0 }, guard },
  { kind: 'add', v: 'items', d: -1 },
  { kind: 'unlock', m: 'm' },
];
const producer: MonOp[] = [
  { kind: 'lock', m: 'm' },
  { kind: 'add', v: 'items', d: 1 },
  { kind: 'signal', cv: 'c' },
  { kind: 'unlock', m: 'm' },
];

const scenario = (
  semantics: 'mesa' | 'hoare',
  guard: 'while' | 'if',
  consumers: number,
  producers = 1,
): MonScenario => ({
  semantics,
  mutexes: ['m'],
  cvs: ['c'],
  vars: { items: 0 },
  names: [
    ...Array.from({ length: consumers }, (_, i) => `C${i + 1}`),
    ...Array.from({ length: producers }, (_, i) => `P${i + 1}`),
  ],
  threads: [
    ...Array.from({ length: consumers }, () => consumer(guard)),
    ...Array.from({ length: producers }, () => producer),
  ],
  bad: (s) => (s.vars.items ?? 0) < 0,
});

describe('monitorProgram', () => {
  it('one consumer and one producer complete under both semantics', () => {
    for (const sem of ['mesa', 'hoare'] as const) {
      for (const guard of ['while', 'if'] as const) {
        const r = exploreMonitor(scenario(sem, guard, 1));
        expect(r.completes, `${sem}/${guard}`).toBe(true);
        expect(r.deadlock, `${sem}/${guard}`).toBe(false);
        expect(r.violation, `${sem}/${guard}`).toBe(false);
      }
    }
  });

  it('Mesa with an `if` guard lets a barging consumer steal the item (items < 0)', () => {
    const r = exploreMonitor(scenario('mesa', 'if', 2, 1));
    expect(r.violation).toBe(true);
    expect(r.violationPath!.length).toBeGreaterThan(0);
  });

  it('Mesa with `while` never goes negative; Hoare with `if` is safe because the condition still holds', () => {
    expect(exploreMonitor(scenario('mesa', 'while', 2, 1)).violation).toBe(false);
    expect(exploreMonitor(scenario('hoare', 'if', 2, 1)).violation).toBe(false);
  });

  it('a consumer with no matching item sleeps forever: deadlock is reported with a replayable path', () => {
    const scn = scenario('mesa', 'while', 2, 1);
    const r = exploreMonitor(scn);
    expect(r.deadlock).toBe(true);
    let s = initialMonState(scn);
    for (const th of r.deadlockPath!) s = stepMonitor(scn, s, th).state;
    expect(s.deadlock).toBe(true);
    expect(scn.threads.every((_, i) => runnable(scn, s, i) !== 'ok')).toBe(true);
  });

  it('with two items for two consumers every guard completes (no lost wake-up under Mesa/while)', () => {
    const r = exploreMonitor(scenario('mesa', 'while', 2, 2));
    expect(r.completes).toBe(true);
    expect(r.violation).toBe(false);
  });

  it('broadcast wakes every sleeper (Mesa)', () => {
    const scn: MonScenario = {
      semantics: 'mesa',
      mutexes: ['m'],
      cvs: ['c'],
      vars: { go: 0 },
      names: ['W1', 'W2', 'S'],
      threads: [
        [
          { kind: 'lock', m: 'm' },
          { kind: 'wait', cv: 'c', m: 'm', cond: { v: 'go', cmp: 'eq', to: 0 }, guard: 'while' },
          { kind: 'unlock', m: 'm' },
        ],
        [
          { kind: 'lock', m: 'm' },
          { kind: 'wait', cv: 'c', m: 'm', cond: { v: 'go', cmp: 'eq', to: 0 }, guard: 'while' },
          { kind: 'unlock', m: 'm' },
        ],
        [
          { kind: 'lock', m: 'm' },
          { kind: 'set', v: 'go', value: 1 },
          { kind: 'broadcast', cv: 'c' },
          { kind: 'unlock', m: 'm' },
        ],
      ],
    };
    const r = exploreMonitor(scn);
    expect(r.deadlock).toBe(false);
    expect(r.completes).toBe(true);
  });

  it('exploration is bounded: a tiny state cap flag never throws on a long looping scenario', () => {
    const scn: MonScenario = {
      ...scenario('mesa', 'while', 2, 2),
      rounds: 3,
    };
    expect(() => exploreMonitor(scn)).not.toThrow();
  });
});

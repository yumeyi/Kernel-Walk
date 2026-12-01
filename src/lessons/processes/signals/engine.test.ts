import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { CODE } from './code';
import {
  PHASES,
  SCENARIOS,
  SIGNALS,
  addPending,
  outcome,
  simulate,
  type ScenarioId,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('signals', () => {
  it('default action: SIGINT with no handler terminates the process', () => {
    expect(outcome('SIGINT', {}, [])).toBe('terminate');
    expect(simulate('default').at(-1)!.state.alive).toBe(false);
  });
  it('a handler lets the process survive and run the handler exactly once; SIGINT is blocked while it runs', () => {
    const t = simulate('handler');
    // it survives the signal and then ends on its own: main() returns 0
    expect(t.at(-1)!.state).toMatchObject({
      alive: false,
      doing: 'exited',
      handled: 1,
      inHandler: false,
      mask: [],
    });
    expect(t.find((s) => s.narration.key === 'hand.running')!.state.doing).toBe('pause');
    expect(t.find((s) => s.state.inHandler)!.state.mask).toContain('SIGINT');
    expect(outcome('SIGINT', { SIGINT: 'handler' }, [])).toBe('handler');
    expect(outcome('SIGINT', { SIGINT: 'ignore' }, [])).toBe('ignored');
  });
  it('a blocked signal stays pending; standard signals are not queued; unblocking delivers it once', () => {
    expect(outcome('SIGUSR1', { SIGUSR1: 'handler' }, ['SIGUSR1'])).toBe('pending');
    expect(addPending(addPending([], 'SIGUSR1'), 'SIGUSR1')).toEqual(['SIGUSR1']);
    const t = simulate('blocked');
    expect(t.some((s) => s.state.pending.includes('SIGUSR1'))).toBe(true);
    expect(t.find((s) => s.state.inHandler)!.state.mask).toContain('SIGUSR1');
    expect(t.at(-1)!.state.handled).toBe(1);
    expect(t.at(-1)!.state.pending).toEqual([]);
    expect(t.at(-1)!.state.mask).toEqual([]);
  });
  it('SIGKILL can be neither caught, blocked nor ignored', () => {
    expect(outcome('SIGKILL', { SIGKILL: 'handler' }, ['SIGKILL'])).toBe('terminate');
    expect(outcome('SIGKILL', { SIGKILL: 'ignore' }, [])).toBe('terminate');
    expect(SIGNALS.find((s) => s.name === 'SIGKILL')!.catchable).toBe(false);
    expect(simulate('kill').at(-1)!.state.alive).toBe(false);
  });
  it('default actions match the table: SIGSEGV dumps core, SIGCHLD is ignored, SIGTERM terminates', () => {
    expect(outcome('SIGSEGV', {}, [])).toBe('core');
    expect(outcome('SIGCHLD', {}, [])).toBe('ignoreDefault');
    expect(outcome('SIGTERM', {}, [])).toBe('terminate');
    expect(outcome('SIGSTOP', { SIGSTOP: 'handler' }, ['SIGSTOP'])).toBe('stop');
    expect(outcome('SIGTSTP', {}, [])).toBe('stop');
    expect(outcome('SIGCONT', {}, [])).toBe('continue');
    expect(SIGNALS.find((s) => s.name === 'SIGINT')!.num).toBe(2);
    expect(SIGNALS.find((s) => s.name === 'SIGKILL')!.num).toBe(9);
    expect(SIGNALS.find((s) => s.name === 'SIGSEGV')!.num).toBe(11);
    expect(SIGNALS.find((s) => s.name === 'SIGTERM')!.num).toBe(15);
  });
  it('a dead process never runs a handler afterwards; phases are valid', () => {
    for (const sc of SCENARIOS) {
      let dead = false;
      for (const s of simulate(sc)) {
        if (!s.state.alive) dead = true;
        if (dead) expect(s.state.inHandler).toBe(false);
        expect(PHASES).toContain(s.state.phase);
      }
    }
  });
  it('the handler scenario ends on return 0 (got_sigint ended the loop), not on pause()', () => {
    const end = simulate('handler').at(-1)!;
    expect(end.narration.key).toBe('hand.again');
    expect(end.marks).toEqual(['main-return']);
  });
  it('sigdemo.c is shown in main() while it sets up, never in a compute loop', () => {
    for (const sc of ['handler', 'blocked', 'kill'] as const) {
      const t = simulate(sc);
      for (const s of t) expect(s.state.doing, `${sc} ${s.narration.key}`).not.toBe('compute');
      for (const s of t.filter((x) =>
        ['block', 'send', 'send2', 'install-kill', 'kill-fail'].some((m) => x.marks?.includes(m)),
      ))
        expect(s.state.doing, s.narration.key).toBe('main');
    }
    expect(simulate('default')[1]!.state.doing).toBe('compute');
    expect(strings.en['hand.again']).not.toMatch(/would now/);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? [])
          expect(CODE[p.id as ScenarioId].marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    expect(unusedMarks(CODE.default, [simulate('default')])).toEqual([]);
    expect(
      unusedMarks(
        CODE.handler,
        SCENARIOS.filter((sc) => sc !== 'default').map((sc) => simulate(sc)),
      ),
    ).toEqual([]);
  });
});

import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { CODE } from './code';
import { PHASES, SCENARIOS, SIGNALS, addPending, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('signals', () => {
  it('default action: SIGINT with no handler terminates the process', () => {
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
  });
  it('a blocked signal stays pending; standard signals are not queued; unblocking delivers it once', () => {
    expect(addPending(addPending([], 'SIGUSR1'), 'SIGUSR1')).toEqual(['SIGUSR1']);
    const t = simulate('blocked');
    expect(t.some((s) => s.state.pending.includes('SIGUSR1'))).toBe(true);
    expect(t.find((s) => s.state.inHandler)!.state.mask).toContain('SIGUSR1');
    expect(t.at(-1)!.state.handled).toBe(1);
    expect(t.at(-1)!.state.pending).toEqual([]);
    expect(t.at(-1)!.state.mask).toEqual([]);
  });
  it('SIGKILL can be neither caught, blocked nor ignored', () => {
    expect(SIGNALS.find((s) => s.name === 'SIGKILL')!.catchable).toBe(false);
    expect(simulate('kill').at(-1)!.state.alive).toBe(false);
  });
  it('default actions match the table: SIGSEGV dumps core, SIGCHLD is ignored, SIGTERM terminates', () => {
    const action = (n: string) => SIGNALS.find((s) => s.name === n)!.action;
    expect(action('SIGSEGV')).toBe('core');
    expect(action('SIGCHLD')).toBe('ignore');
    expect(action('SIGTERM')).toBe('terminate');
    expect(action('SIGSTOP')).toBe('stop');
    expect(SIGNALS.find((s) => s.name === 'SIGSTOP')!.catchable).toBe(false);
    expect(action('SIGTSTP')).toBe('stop');
    expect(action('SIGCONT')).toBe('continue');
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

describe('signals Fix16', () => {
  it('L-U03-01: the terminal shows ^C at the key press, before delivery', () => {
    for (const sc of ['default', 'handler'] as const) {
      const t = simulate(sc);
      const press = t.findIndex((s) => s.marks?.includes('ctrl-c'));
      expect(t[press - 1]!.state.output, sc).not.toContain('^C');
      for (const st of t.slice(press)) expect(st.state.output[0], sc).toBe('^C');
    }
    expect(simulate('handler').find((s) => s.narration.key === 'hand.run')!.state.output).toEqual([
      '^C',
      'got SIGINT, cleaning up',
    ]);
  });
  it('M-U03-01: the tip says the two scenarios run two different programs', () => {
    expect(contentEn).not.toContain('only difference');
    expect(contentZh).not.toContain('唯一的差別');
    expect(contentEn).toContain('the second (`sigdemo.c`) installs one with `sigaction()`');
    expect(contentZh).toContain('第二個程式（`sigdemo.c`）用 `sigaction()` 安裝了處理常式');
  });
});

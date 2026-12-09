import { describe, expect, it } from 'vitest';
import { code } from './code';
import { GUEST_CODE, SCENARIOS, simulate } from './engine';
import { strings } from './strings';

const final = (s: (typeof SCENARIOS)[number]) => simulate(s).at(-1)!.state;

describe('trap-and-emulate walkthrough', () => {
  it('a privileged instruction traps; only the virtual flag changes', () => {
    const t = simulate('trap');
    const trap = t.find((s) => s.narration.key === 'step.trap')!.state;
    expect(trap).toMatchObject({ cpu: 'kernel', runner: 'vmm' });
    const emulated = t.find((s) => s.narration.key === 'step.emulate')!.state;
    expect(emulated).toMatchObject({ vif: 0, rif: 1 });
    expect(final('trap')).toMatchObject({ cpu: 'user', verdict: 'ok', vif: 0, rif: 1 });
  });

  it('the hypervisor never turns the real interrupt flag off', () => {
    for (const sc of SCENARIOS) for (const s of simulate(sc)) expect(s.state.rif).toBe(1);
  });

  it('a sensitive but unprivileged instruction does not trap and leaks the real flag', () => {
    const t = simulate('sensitive');
    expect(t.filter((s) => s.narration.key === 'step.trap')).toHaveLength(1); // only the cli
    const f = final('sensitive');
    expect(f.seen).toBe(1);
    expect(f.vif).toBe(0);
    expect(f.verdict).toBe('broken');
  });

  it('binary translation reads the virtual flag without any trap, and caches the block', () => {
    const t = simulate('translate');
    expect(t.some((s) => s.state.runner === 'vmm')).toBe(false);
    const f = final('translate');
    expect(f).toMatchObject({ seen: 0, vif: 0, cache: 1, verdict: 'ok' });
  });

  it('the guest kernel always runs in user mode when it executes', () => {
    for (const sc of SCENARIOS)
      for (const s of simulate(sc))
        if (s.state.runner === 'guest') expect(s.state.cpu).toBe('user');
  });

  for (const sc of SCENARIOS) {
    it(`${sc}: every step emits valid strings keys and code marks`, () => {
      const keys = new Set(Object.keys(strings.en));
      for (const step of simulate(sc)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], m).toBeDefined();
      }
    });
  }
  it('summaries and a whole-block cache hit point at no guest line; BT starts in no phase', () => {
    for (const sc of SCENARIOS)
      for (const st of simulate(sc))
        if (st.state.phase === 'result' || st.narration.key === 'step.cacheHit')
          expect(st.state.line, `${sc}: ${st.narration.key}`).toBeNull();
    expect(simulate('translate')[0]!.state.phase).toBeNull();
  });

  // Fix4 M-virtualization-01: running the translated block highlighted the original cli / pushf,
  // the instructions that trap, while the narration said nothing traps.
  it('translated instructions highlight the rewritten lines, not the originals', () => {
    const t = simulate('translate');
    const run = t.find((s) => s.narration.key === 'step.runTranslated')!;
    const pushf = t.find((s) => s.narration.key === 'step.pushfTranslated')!;
    expect(run.marks).toEqual(['bt-cli']);
    expect(pushf.marks).toEqual(['bt-pushf']);
    expect(code.marks['bt-cli']).toHaveLength(1);
    expect(code.marks['bt-pushf']).toHaveLength(1);
    expect(code.marks['cli']).not.toContain(code.marks['bt-cli']![0]);
    expect(code.marks['rewrite']).toEqual(
      expect.arrayContaining([code.marks['bt-cli']![0], code.marks['bt-pushf']![0]]),
    );
  });
  // Fix4 L-virtualization-01: the init step lit "guest instruction runs" before anything ran.
  it('every scenario starts in no phase', () => {
    for (const sc of SCENARIOS) expect(simulate(sc)[0]!.state.phase, sc).toBeNull();
    expect(simulate('trap')[1]!.state.phase).not.toBeNull();
  });
});

// Fix14 L-trap-and-emulate-01 (owner decision D5): the critical section disables interrupts
// before it reads counter, so cli is the first guest instruction everywhere.
describe('Fix14 trap-and-emulate: cli comes before the read of counter', () => {
  it('the guest code and the code panel start with cli, then mov eax, [counter]', () => {
    expect(GUEST_CODE.map((c) => c.text)).toEqual([
      'cli',
      'mov eax, [counter]',
      'add eax, 1',
      'mov [counter], eax',
      'pushf',
    ]);
    expect(code.marks['cli']![0]!).toBeLessThan(code.marks['load']![0]!);
    expect(code.marks['load']![0]!).toBeLessThan(code.marks['add']![0]!);
  });

  it('trap: the first step traps on cli, then load and add run directly after the resume', () => {
    const t = simulate('trap');
    expect(t.map((s) => s.narration.key)).toEqual([
      'step.init',
      'step.trap',
      'step.emulate',
      'step.resume',
      'step.direct',
      'step.direct',
      'step.resultTrap',
    ]);
    expect(t[1]!.state.line).toBe(0);
    expect(t[3]!.state.line).toBe(1);
    expect(t[4]!).toMatchObject({ marks: ['load'], state: { line: 1, vif: 0 } });
    expect(t[5]!).toMatchObject({ marks: ['add'], state: { line: 2 } });
  });

  it('every highlighted guest line is the instruction the step names', () => {
    for (const sc of SCENARIOS)
      for (const s of simulate(sc)) {
        const line = s.state.line;
        if (line === null) continue;
        const text = GUEST_CODE[line]!.text;
        if (s.marks?.includes('cli') || s.marks?.includes('bt-cli')) expect(text).toBe('cli');
        if (s.marks?.includes('load')) expect(text).toBe('mov eax, [counter]');
        if (s.marks?.includes('add')) expect(text).toBe('add eax, 1');
        if (s.marks?.includes('pushf') || s.marks?.includes('bt-pushf')) expect(text).toBe('pushf');
      }
    expect(strings.en['step.scan']).toContain('`cli` … `pushf`');
    expect(strings['zh-TW']['step.scan']).toContain('`cli` … `pushf`');
  });
});

describe('Fix16 L-U26-03, L-U26-01', () => {
  it('the emulate step lights the decode line it narrates', () => {
    expect(strings.en['step.emulate']).toMatch(/decodes/);
    const lines = code.code.split('\n');
    expect(code.marks['emulate']!.map((n) => lines[n - 1]!.trim())).toContain(
      'decode the faulting instruction',
    );
  });
  it('setup steps are no phase, so a rail jump never lands on an unlit step', () => {
    for (const sc of SCENARIOS)
      for (const s of simulate(sc))
        if (s.state.phase === null) expect(s.narration.key).toMatch(/^step\.init/);
  });
});

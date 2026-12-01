import { describe, expect, it } from 'vitest';
import { code } from './code';
import { INSTRUCTIONS, SCENARIOS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('dual-mode operation', () => {
  it('ring and mode bit always agree, and every scenario ends in user mode', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      for (const s of t) expect(s.state.ring).toBe(s.state.kernel ? 0 : 3);
      expect(t.at(-1)!.state.kernel).toBe(false);
      expect(t[0]!.state.kernel).toBe(false);
    }
  });
  it('the mode changes exactly twice in a system call and an interrupt', () => {
    for (const sc of ['syscall', 'interrupt'] as const) {
      const modes = simulate(sc).map((s) => s.state.kernel);
      const flips = modes.filter((m, i) => i > 0 && m !== modes[i - 1]).length;
      expect(flips, sc).toBe(2);
    }
  });
  it('a privileged instruction in user mode faults, never executes, and kills the program', () => {
    const t = simulate('privileged');
    const at = t.findIndex((s) => s.state.instr?.name === 'hlt');
    // the attempt is shown as attempted; the refusal comes with the fault, as the narration says
    expect(t[at]!.state.kernel).toBe(false);
    expect(t[at]!.state.instr!.outcome).toBe('trying');
    expect(t[at + 1]!.state).toMatchObject({
      kernel: true,
      instr: { name: 'hlt', outcome: 'fault' },
    });
    expect(t.at(-1)!.state.killed).toBe(true);
    expect(t.some((s) => s.state.instr?.name === 'hlt' && s.state.instr.outcome === 'ok')).toBe(
      false,
    );
  });
  it('no privileged instruction is ever marked as executed in user mode', () => {
    const priv = new Set(
      INSTRUCTIONS.filter((i) => i.privileged).flatMap((i) => i.name.split(/[ ,/]+/)),
    );
    for (const sc of SCENARIOS)
      for (const s of simulate(sc)) {
        if (!s.state.kernel && s.state.instr?.outcome === 'ok')
          expect(priv.has(s.state.instr.name.split(' ')[0]!)).toBe(false);
      }
  });
  it('handler steps highlight the matching function, not the syscall path', () => {
    const marks = (sc: 'interrupt' | 'privileged') => simulate(sc).flatMap((x) => x.marks ?? []);
    expect(marks('interrupt')).toEqual(expect.arrayContaining(['timer-handler', 'timer-sched']));
    expect(marks('privileged')).toEqual(expect.arrayContaining(['hlt', 'gp-kill', 'gp-sched']));
    expect(marks('interrupt')).not.toContain('handler');
    expect(marks('privileged')).not.toContain('handler');
  });
  it('every step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    for (const i of INSTRUCTIONS) expect(keys.has(`instr.${i.id}`)).toBe(true);
  });
  it('every return to user mode goes through iret/sysret in kernel mode, after the kernel work', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      t.forEach((s, i) => {
        if (i > 0 && t[i - 1]!.state.kernel && !s.state.kernel) {
          expect(t[i - 1]!.marks, `${sc}#${i}`).toEqual(['leave']);
          expect(t[i - 1]!.state.phase).toBe('leave');
        }
        // the scheduler still runs in the kernel phase; only the return instruction is "leave"
        if (s.state.phase === 'leave') expect(s.marks, `${sc}#${i}`).toEqual(['leave']);
      });
    }
  });
  it('the kernel entry highlights the path its event takes (IDT for interrupts and faults, LSTAR for syscall)', () => {
    const entry = (sc: (typeof SCENARIOS)[number]) =>
      simulate(sc).find((s) => s.state.phase === 'enter' && s.state.kernel)!.marks;
    expect(entry('syscall')).toEqual(['enter', 'enter-lstar']);
    expect(entry('interrupt')).toEqual(['enter', 'enter-idt']);
    expect(entry('privileged')).toEqual(['enter', 'enter-idt']);
  });
  it('the instruction table shows only mnemonics; explanations are translated strings', () => {
    for (const i of INSTRUCTIONS) {
      expect(i.name, i.id).not.toMatch(/[()]|\b(own|memory|program|the|mask|base|tables|ports)\b/);
      expect(strings['zh-TW'][`instr.${i.id}` as keyof (typeof strings)['zh-TW']]).toBeTruthy();
    }
  });
});

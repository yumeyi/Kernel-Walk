import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { code } from './code';
import { EXPORTED, PHASES, SCENARIOS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('kernel modules', () => {
  it('a normal module is loaded, registered, used and fully removed', () => {
    const t = simulate('normal');
    expect(t.some((s) => s.state.registered)).toBe(true);
    expect(t.some((s) => s.narration.key === 'step.use')).toBe(true);
    const end = t.at(-1)!.state;
    expect(end).toMatchObject({ loaded: false, registered: false, memoryKb: 0, refcount: 0 });
    expect(end.resolved).toEqual([]);
  });
  it('only symbols the kernel exports are ever resolved', () => {
    for (const sc of SCENARIOS)
      for (const s of simulate(sc)) for (const r of s.state.resolved) expect(EXPORTED).toContain(r);
  });
  it('an unknown symbol aborts the load before init: the module never registers, memory is freed', () => {
    const t = simulate('missing');
    expect(t.some((s) => s.state.registered)).toBe(false);
    expect(t.some((s) => s.narration.key === 'step.init')).toBe(false);
    const end = t.at(-1)!.state;
    expect(end.loaded).toBe(false);
    expect(end.memoryKb).toBe(0);
    expect(end.shell!.result).toContain('Unknown symbol');
  });
  it('rmmod is refused while the use count is positive and succeeds after it drops to zero', () => {
    const t = simulate('busy');
    const refused = t.find((s) => s.narration.key === 'step.rmBusy')!.state;
    expect(refused.refcount).toBe(1);
    expect(refused.loaded).toBe(true);
    const idx = t.findIndex((s) => s.narration.key === 'step.rmBusy');
    const exit = t.findIndex((s) => s.narration.key === 'step.exit');
    expect(exit).toBeGreaterThan(idx);
    expect(t[exit]!.state.refcount).toBe(0);
    expect(t.at(-1)!.state.loaded).toBe(false);
  });
  it('module memory is only held while loaded; phases are valid', () => {
    for (const sc of SCENARIOS)
      for (const s of simulate(sc)) {
        expect(s.state.loaded || s.state.memoryKb === 0).toBe(true);
        expect(PHASES).toContain(s.state.phase);
        if (s.state.registered) expect(s.state.loaded).toBe(true);
      }
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    expect(
      unusedMarks(
        code,
        SCENARIOS.map((sc) => simulate(sc)),
      ),
    ).toEqual([]);
  });
  it('the unknown-symbol step highlights code that mentions the missing symbol', () => {
    const unknown = simulate('missing').find((s) => s.narration.key === 'step.unknown')!;
    const lines = code.code.split('\n');
    const shown = (unknown.marks ?? []).flatMap((m) => code.marks[m]!.map((n) => lines[n - 1]!));
    expect(shown.some((l) => l.includes('secret_helper'))).toBe(true);
  });
  it('the /dev node is made with mknod: register_chrdev alone gives udev nothing to create', () => {
    for (const text of [strings.en['step.init'], strings['zh-TW']['step.init'], code.code]) {
      expect(text).toContain('mknod /dev/hello c <major> 0');
      expect(text).not.toMatch(/udev,? or (with )?`?mknod|由 udev 或 `mknod`/);
    }
    expect(strings.en['step.init']).toContain('device_create()');
  });
  it('init and exit highlight what they run, not only the function header (S-hardware-13)', () => {
    const lines = code.code.split('\n');
    const shown = (key: string) => {
      const step = simulate('normal').find((s) => s.narration.key === key)!;
      return (step.marks ?? []).flatMap((m) => code.marks[m]!.map((n) => lines[n - 1]!));
    };
    const init = shown('step.init');
    expect(init.some((l) => l.includes('register_chrdev('))).toBe(true);
    expect(init.some((l) => l.includes('hello: loaded'))).toBe(true);
    expect(init.some((l) => l.includes('secret_helper'))).toBe(false);
    const exit = shown('step.exit');
    expect(exit.some((l) => l.includes('unregister_chrdev('))).toBe(true);
    expect(exit.some((l) => l.includes('hello: unloaded'))).toBe(true);
  });
  it('Fix6: the narration explains why the log shows hello: read() twice', () => {
    const use = simulate('normal').find((x) => x.narration.key === 'step.use')!;
    expect(use.state.log.filter((l) => l === 'hello: read()')).toHaveLength(2);
    expect(strings.en['step.use']).toContain('the handler runs twice');
    expect(strings['zh-TW']['step.use']).toContain('處理常式執行兩次');
  });
});

describe('kernel-modules Fix16', () => {
  it('L-U02-V-01: the refused rmmod lights the use-count check; a successful one does not', () => {
    const t = simulate('busy');
    const marks = (k: string) => t.filter((s) => s.narration.key === k).map((s) => s.marks);
    expect(marks('step.rmBusy')).toEqual([['rmmod', 'busy']]);
    for (const sc of SCENARIOS)
      for (const st of simulate(sc))
        if (st.narration.key !== 'step.rmBusy') expect(st.marks).not.toContain('busy');
    expect(code.marks.busy).toHaveLength(1);
  });
  it('L-U02-05: the shell line is valid shell, with the note as a shell comment', () => {
    const cmds = simulate('busy').map((s) => s.state.shell?.cmd ?? '');
    expect(cmds).toContain('exec 3< /dev/hello   # fd 3 stays open');
    expect(cmds.some((c) => c.includes('(stays open)'))).toBe(false);
  });
});

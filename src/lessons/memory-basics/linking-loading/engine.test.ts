import { describe, expect, it } from 'vitest';
import { code } from './code';
import { PHASES, SCENARIOS, phasesFor, simulate } from './engine';
import { strings } from './strings';

const last = (s: (typeof SCENARIOS)[number]) => simulate(s).at(-1)!.state;

describe('linking and loading', () => {
  // Fix16 L-U13-04: ld.so maps every DT_NEEDED library, then relocates (glibc dl_main)
  it('the code maps the libraries before relocating the GOT, and the ldso step says so', () => {
    const ldso = simulate('dynamic').find((s) => s.narration.key === 'dyn.ldso')!;
    expect(ldso.marks).toEqual(expect.arrayContaining(['ldso', 'got-init']));
    expect(code.code.indexOf('mmap(lib')).toBeLessThan(code.code.indexOf('relocate_got_entries'));
    expect(strings.en['dyn.ldso']).toMatch(/relocations/);
    expect(strings['zh-TW']['dyn.ldso']).toMatch(/重定位/);
  });

  it('static linking puts one library copy into every program', () => {
    const s = last('static');
    expect(s.libCopies).toBe(2);
    expect(s.procs.flatMap((p) => p.segs).some((g) => g.shared)).toBe(false);
    expect(s.files.find((f) => f.name === 'prog1')!.kb).toBeGreaterThan(100);
  });

  it('dynamic linking shares one copy among processes', () => {
    const s = last('dynamic');
    expect(s.libCopies).toBe(1);
    expect(s.procs).toHaveLength(2);
    for (const p of s.procs)
      expect(p.segs.some((g) => g.shared && g.key === 'seg.libc')).toBe(true);
    expect(s.files.find((f) => f.name === 'prog1')!.kb).toBeLessThan(100);
  });

  it('lazy binding: the GOT slot points at the stub until the first call resolves it', () => {
    const t = simulate('dynamic');
    const at = (key: string) => t.find((x) => x.narration.key === key)!.state.got[0]?.value;
    expect(at('dyn.load')).toBe('stub');
    expect(at('dyn.firstCall')).toBe('stub');
    expect(at('dyn.resolve')).toBe('resolved');
    expect(at('dyn.secondCall')).toBe('resolved');
  });

  it('dlopen maps the plugin and dlclose removes it again', () => {
    const t = simulate('dlopen');
    const mapped = t.find((x) => x.narration.key === 'dl.mapped')!.state;
    expect(mapped.procs[0]!.segs.some((g) => g.key === 'seg.plugin')).toBe(true);
    expect(last('dlopen').procs[0]!.segs.some((g) => g.key === 'seg.plugin')).toBe(false);
  });

  it('every step uses valid strings keys, valid marks, valid phases and frozen states', () => {
    for (const sc of SCENARIOS)
      for (const step of simulate(sc)) {
        expect(strings.en).toHaveProperty(step.narration.key);
        expect(PHASES).toContain(step.state.phase);
        expect(Object.isFrozen(step.state)).toBe(true);
        for (const p of step.state.procs) {
          expect(Object.isFrozen(p)).toBe(true);
          expect(Object.isFrozen(p.segs)).toBe(true);
          for (const seg of p.segs) expect(Object.isFrozen(seg)).toBe(true);
        }
        for (const m of step.marks ?? []) expect(code.marks[m], `${sc}:${m}`).toBeDefined();
      }
  });

  it('every stage shown in a scenario’s step list occurs in its trace', () => {
    for (const sc of SCENARIOS) {
      const seen = new Set(simulate(sc).map((x) => x.state.phase));
      for (const p of phasesFor(sc)) expect(seen.has(p), `${sc}:${p}`).toBe(true);
    }
  });

  it('marks belong to the right scenario', () => {
    const dynOnly = ['link-dyn', 'got-init', 'plt', 'resolve', 'fast'];
    for (const step of simulate('static')) {
      for (const m of step.marks ?? []) expect(dynOnly).not.toContain(m);
      expect(step.state.got).toHaveLength(0);
    }
    for (const step of simulate('dlopen'))
      for (const g of step.state.got) expect(g.via).toBe('dlsym');
    for (const step of simulate('dynamic'))
      for (const m of step.marks ?? []) expect(m).not.toBe('link-static');
  });

  it('the static executable is smaller than the whole archive it was built from', () => {
    const s = last('static');
    expect(s.files.find((f) => f.name === 'prog1')!.kb).toBeLessThan(
      s.files.find((f) => f.name === 'libc.a')!.kb,
    );
  });

  // L-memory-basics-05: the static load step also lit “map the dynamic linker”
  it('lights the interpreter mapping only for a dynamically linked program', () => {
    const lines = code.code.split('\n');
    for (const sc of SCENARIOS)
      for (const step of simulate(sc)) {
        const lit = (step.marks ?? []).flatMap((m) => code.marks[m] ?? []);
        const interp = lit.some((n) => lines[n - 1]!.includes('exe->interp'));
        if (step.narration.key === 'static.load') expect(interp, sc).toBe(false);
        if (step.narration.key === 'dyn.load') expect(interp, sc).toBe(true);
      }
  });
});

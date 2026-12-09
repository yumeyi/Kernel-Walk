import { describe, expect, it } from 'vitest';
import { code } from './code';
import { PHASES, SCENARIOS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { unusedMarks } from '@/lessons/_testMarks';

describe('boot process', () => {
  it('phases only move forward and the machine ends at the login prompt in user space', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const idx = t.map((s) => (s.state.phase ? PHASES.indexOf(s.state.phase) : -1));
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
      const end = t.at(-1)!.state;
      expect(end.phase).toBe('login');
      expect(end.userSpace && end.rootMounted).toBe(true);
    }
  });
  it('only the BIOS path loads an MBR; both load bootloader, kernel, initramfs, then init — in that order', () => {
    // the order in which components first appear in RAM
    const loaded = (sc: (typeof SCENARIOS)[number]) => [
      ...new Set(simulate(sc).flatMap((s) => s.state.inRam)),
    ];
    expect(loaded('bios')).toEqual(['mbr', 'bootloader', 'kernel', 'initramfs', 'init']);
    expect(loaded('uefi')).toEqual(['bootloader', 'kernel', 'initramfs', 'init']);
    // the box lists what is in RAM now (Fix16 L-U01-05): once the kernel takes over memory the
    // MBR and bootloader are gone, and switch_root frees the initramfs
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const k = t.findIndex((s) => s.narration.key.startsWith('step.kernelInit'));
      expect(t[k - 1]!.state.inRam, sc).toContain('bootloader');
      expect(t[k]!.state.inRam, sc).toEqual(['kernel', 'initramfs']);
      expect(t.at(-1)!.state.inRam, sc).toEqual(['kernel', 'init']);
      // UEFI loads no MBR code, so its kernel step does not mention freeing it
      expect(t[k]!.narration.key, sc).toBe(
        sc === 'bios' ? 'step.kernelInit' : 'step.kernelInitUefi',
      );
    }
    // the initramfs is loaded with the kernel and freed by switch_root
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const init = t.findIndex((s) => s.narration.key === 'step.init');
      expect(t[init - 1]!.state.inRam).toContain('initramfs');
      expect(t[init]!.state.inRam).not.toContain('initramfs');
    }
  });
  it('the kernel runs after the bootloader, user space after the kernel, and the real init after the root is mounted', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const running = t.map((s) => s.state.running);
      const firstKernel = running.indexOf('kernel');
      expect(firstKernel).toBeGreaterThan(running.lastIndexOf('bootloader'));
      const firstUser = t.findIndex((s) => s.state.userSpace);
      expect(firstUser).toBeGreaterThan(running.lastIndexOf('kernel'));
      // the initramfs /init is PID 1 in user mode before the real root exists
      expect(t[firstUser]!.state.running).toBe('initramfs');
      expect(t[firstUser]!.state.rootMounted).toBe(false);
      for (const s of t) if (s.state.running === 'init') expect(s.state.rootMounted).toBe(true);
    }
  });
  it('every step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        for (const r of step.state.inRam) expect(keys.has(`ram.${r}`)).toBe(true);
      }
    // Each stage has its own mark, and every mark is reached by one of the two paths.
    expect(
      unusedMarks(
        code,
        SCENARIOS.map((sc) => simulate(sc)),
      ),
    ).toEqual([]);
  });

  it('starts powered off: nothing runs and no stage is lit; the firmware is named by type', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      expect(t[0]!.state).toMatchObject({ phase: null, running: 'off', from: null, inRam: [] });
      for (const s of t.slice(1)) {
        expect(s.state.running).not.toBe('off');
        if (s.state.phase === 'firmware') expect(s.state.running).toBe(sc);
      }
    }
  });
  it('the running program is in RAM (outside the firmware); "just read from disk" only when this step read it', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      t.forEach((s, i) => {
        const { running, inRam, from } = s.state;
        if (['mbr', 'bootloader', 'kernel', 'initramfs', 'init'].includes(running)) {
          expect(inRam, `${sc}#${i} ${s.narration.key}`).toContain(running);
        }
        if (from === 'disk')
          expect(t[i - 1]!.state.inRam, `${sc}#${i} ${s.narration.key}`).not.toContain(running);
        if (s.marks?.some((m) => m.endsWith('jump')))
          expect(from, `${sc}#${i} ${s.narration.key}`).toBe('ram');
      });
    }
  });
  it('the highlighted line is run by the program shown as running', () => {
    const bios = simulate('bios');
    const stage2 = bios.find((s) => s.marks?.includes('stage2'))!;
    expect(stage2.state.running).toBe('mbr');
    expect(stage2.state.inRam).toContain('bootloader');
    const jump = bios.find((s) => s.marks?.includes('stage2-jump'))!;
    expect(jump.state.running).toBe('bootloader');
    const uefi = simulate('uefi');
    const loads = uefi.findIndex(
      (s, i) => i > 0 && s.state.inRam.length > uefi[i - 1]!.state.inRam.length,
    );
    expect(uefi[loads]!.marks).toContain('fw-load');
    expect(uefi.find((s) => s.narration.key === 'step.uefiEntry')!.marks).toEqual(['fw-entry']);
  });
  it('kernel start-up highlights every set-up call it narrates', () => {
    const src = code.code.split('\n');
    const marked = (call: string, mark: string) => {
      const line = src.findIndex((l) => l.includes(call)) + 1;
      expect(code.marks[mark], call).toContain(line);
    };
    for (const call of ['setup_memory()', 'setup_interrupts()', 'setup_scheduler()'])
      marked(call, 'setup');
    marked('mount_initramfs()', 'initramfs');
    marked('jump_to(stage2)', 'stage2-jump');
  });
  it('Fix9: the jump into the kernel highlights boot_linux() as well as start_kernel()', () => {
    const line = code.code.split('\n').findIndex((l) => l.includes('boot_linux(kernel')) + 1;
    expect(code.marks['kernel-jump']).toEqual([line]);
    for (const sc of SCENARIOS) {
      const s = simulate(sc).find((x) => x.narration.key === 'step.kernelStart')!;
      expect(s.marks, sc).toEqual(['kernel-jump', 'kernel']);
    }
  });
});

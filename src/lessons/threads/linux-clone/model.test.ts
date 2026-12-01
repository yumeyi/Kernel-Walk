import { describe, expect, it } from 'vitest';
import { code } from './code';
import { activeMarks, CLONE_FLAGS, evaluateClone, fixDependencies, type CloneFlags } from './model';
import { PRESETS } from './presets';

function allCombinations(): CloneFlags[] {
  const out: CloneFlags[] = [];
  for (let mask = 0; mask < 32; mask++) {
    out.push({
      vm: Boolean(mask & 1),
      fs: Boolean(mask & 2),
      files: Boolean(mask & 4),
      sighand: Boolean(mask & 8),
      thread: Boolean(mask & 16),
    });
  }
  return out;
}

describe('linux-clone model', () => {
  it('evaluates fork() and pthread_create() presets accurately', () => {
    const forkPreset = PRESETS.find((p) => p.id === 'fork')!;
    const forkEval = evaluateClone(forkPreset.flags);
    expect(forkEval.valid).toBe(true);
    expect(forkEval.kind).toBe('process');
    expect(forkEval.structs.mm).toBe('cow');
    expect(forkEval.behaviors.sameGetpid).toBe(false);
    expect(forkEval.behaviors.reapedByWait).toBe(true);
    expect(forkEval.childIds.tgid).not.toBe(forkEval.parentIds.tgid);

    const pthreadPreset = PRESETS.find((p) => p.id === 'pthread')!;
    const pthreadEval = evaluateClone(pthreadPreset.flags);
    expect(pthreadEval.valid).toBe(true);
    expect(pthreadEval.kind).toBe('thread');
    expect(pthreadEval.structs.mm).toBe('shared');
    expect(pthreadEval.structs.tgid).toBe('shared');
    expect(pthreadEval.behaviors.sameGetpid).toBe(true);
    expect(pthreadEval.behaviors.reapedByWait).toBe(false);
    expect(pthreadEval.childIds.tgid).toBe(pthreadEval.parentIds.tgid);
  });

  it('rejects CLONE_THREAD alone with both EINVAL rules when appropriate', () => {
    const invalidPreset = PRESETS.find((p) => p.id === 'invalid-thread')!;
    const ev = evaluateClone(invalidPreset.flags);
    expect(ev.valid).toBe(false);
    expect(ev.kind).toBe('invalid');
    expect(ev.einvalReasons).toEqual(['thread-needs-sighand']);

    const sighandOnly = evaluateClone({
      vm: false,
      fs: false,
      files: false,
      sighand: true,
      thread: false,
    });
    expect(sighandOnly.valid).toBe(false);
    expect(sighandOnly.einvalReasons).toEqual(['sighand-needs-vm']);
  });

  it('validates all 32 flag subsets against kernel copy_process rules', () => {
    const combos = allCombinations();
    let validCount = 0;
    for (const f of combos) {
      const ev = evaluateClone(f);
      const expectedValid = !((f.sighand && !f.vm) || (f.thread && !f.sighand));
      expect(ev.valid).toBe(expectedValid);
      if (ev.valid) validCount++;

      const fixed = fixDependencies(f);
      expect(evaluateClone(fixed).valid).toBe(true);
      // Fixing dependencies never clears an already enabled flag.
      for (const k of CLONE_FLAGS) {
        if (f[k]) expect(fixed[k]).toBe(true);
      }
    }
    // 2 (vm, sighand, thread choices: 000, 100, 110, 111 = 4) * 4 (fs, files) = 16 valid.
    expect(validCount).toBe(16);
  });

  it('emits only marks defined in code.ts for all presets and structs', () => {
    const structs = [null, 'mm', 'fs', 'files', 'sighand', 'tgid', 'private'] as const;
    for (const p of PRESETS) {
      for (const s of structs) {
        for (const m of activeMarks(p.flags, s)) {
          expect(
            code.marks[m]?.length ?? 0,
            `preset ${p.id}, struct ${s}: unknown mark ${m}`,
          ).toBeGreaterThan(0);
        }
      }
    }
  });
  it('selecting a structure does not highlight the flag line of a flag that is off (M-threads-04)', () => {
    const fork = PRESETS.find((p) => p.id === 'fork')!.flags;
    for (const s of ['mm', 'fs', 'files', 'sighand', 'tgid'] as const) {
      expect(activeMarks(fork, s).filter((m) => m.startsWith('flag-'))).toEqual([]);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { code } from './code';
import { PHASES, READ_FN, SCENARIOS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('vfs dispatch', () => {
  it('all file systems share the generic steps but resolve to different functions', () => {
    const traces = SCENARIOS.map((s) => simulate(s));
    expect(new Set(traces.map((t) => t.length)).size).toBe(1);
    for (const s of SCENARIOS) {
      const t = simulate(s);
      expect(t.some((x) => x.state.fn === READ_FN[s])).toBe(true);
    }
    expect(new Set(Object.values(READ_FN)).size).toBe(3);
  });
  it('phases advance monotonically and every VFS object is visited', () => {
    const t = simulate('ext4');
    const idx = t.map((x) => PHASES.indexOf(x.state.phase));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    const seen = new Set(t.map((x) => x.state.object));
    for (const o of ['superblock', 'inode', 'dentry', 'file'])
      expect(seen.has(o as never)).toBe(true);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
});

describe('Fix4 vfs findings', () => {
  const lineOf = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 1]!;

  it('vfs_read() checks the file object, not inode permissions; dentry and superblock are not used by read (M-fs-implementation-01)', () => {
    for (const id of SCENARIOS) {
      const t = simulate(id);
      const checks = t.find((x) => x.narration.key === 'step.checks')!;
      expect(checks.state.object).toBe('file');
      for (const x of t)
        if (x.state.object === 'dentry' || x.state.object === 'superblock') {
          expect(x.state.fn).toBeNull();
          expect(x.marks).toEqual([]);
        }
    }
    expect(strings.en['step.checks']).toMatch(/open\(\) already did that/);
    expect(strings.en['step.checks']).not.toMatch(/do permissions allow it/);
  });

  it('the fd lookup lights table[fd] (L-fs-implementation-02)', () => {
    const t = simulate('ext4');
    expect(t.find((x) => x.narration.key === 'step.fdget')!.marks).toEqual(['fdget']);
    expect(lineOf('fdget')).toContain('table[fd]');
    expect(strings.en['ops.title']).toContain('read_iter');
  });

  it('FAT and NFS look in the page cache first, like ext4 (L-fs-implementation-03)', () => {
    for (const k of ['fs.ext4a', 'fs.fata', 'fs.nfsa'] as const) {
      expect(strings.en[k]).toContain('page cache');
      expect(strings['zh-TW'][k]).toContain('page cache');
    }
  });

  it('no “a ext4” article (L-fs-implementation-04)', () => {
    expect(strings.en['step.init']).not.toMatch(/ a \{fs\}/);
  });
});

describe('Fix16 vfs findings', () => {
  it('L-U22-06: the fdget step names the function of the listing it lights', () => {
    for (const sc of SCENARIOS) {
      const st = simulate(sc).find((x) => x.narration.key === 'step.fdget')!;
      expect(st.state.fn).toBe('sys_read');
      expect(code.code).toContain('sys_read(');
    }
  });
});

import { describe, expect, it } from 'vitest';
import { code } from './code';
import { SCENARIOS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const reads = (s: (typeof SCENARIOS)[number]) => simulate(s).at(-1)!.state.diskReads;

describe('open/read path', () => {
  it('cold caches: 3 dir inodes + 3 dir blocks + file inode + data block = 8 disk reads', () => {
    expect(reads('cold')).toBe(8);
  });
  it('a warm directory cache skips all directory I/O; only the data block is read', () => {
    expect(reads('dcache')).toBe(1);
  });
  it('everything cached needs no disk read at all', () => {
    expect(reads('hot')).toBe(0);
  });
  it('the offset advances and a descriptor is returned', () => {
    const s = simulate('cold').at(-1)!.state;
    expect(s.fd).toBe(3);
    expect(s.offset).toBe(100);
    expect(s.resolved).toEqual(['home', 'me', 'a.txt']);
  });
  it('disk reads never decrease and every step emits valid keys and marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      let prev = 0;
      for (const step of simulate(p.id)) {
        expect(step.state.diskReads).toBeGreaterThanOrEqual(prev);
        prev = step.state.diskReads;
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
  it('only cache steps highlight a cache chip; a dentry hit highlights dir_lookup()', () => {
    const cacheKeys =
      /^step\.(dentryHit|found|dirInode(Hit|Read)|dirBlock(Hit|Read)|fileInode(Hit|Read)|data(Hit|Read))$/;
    for (const sc of SCENARIOS)
      for (const st of simulate(sc)) {
        if (!cacheKeys.test(st.narration.key))
          expect(st.state.touched, `${sc}: ${st.narration.key}`).toBeNull();
        if (st.narration.key === 'step.dentryHit') expect(st.marks).toEqual(['dentry']);
      }
    const lookup = code.marks.dentry!.map((n) => code.code.split('\n')[n - 1]);
    expect(lookup.join('')).toContain('dir_lookup');
  });
});

describe('Fix4 fs-open-read-path findings (L-fs-implementation-01)', () => {
  const lines = (m: string) => (code.marks[m] ?? []).map((n) => code.code.split('\n')[n - 1]!);

  it('the file inode, offset advance and return steps light the lines they describe', () => {
    expect(lines('inode').join()).not.toMatch(/next directory/);
    expect(lines('copy').join()).toContain('f->offset += (long)n;');
    const t = simulate('cold');
    expect(t.find((x) => x.narration.key === 'step.readDone')!.marks).toEqual(['ret']);
    expect(lines('ret').join()).toContain('return (ssize_t)n;');
  });
});

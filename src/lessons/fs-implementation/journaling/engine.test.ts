import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  DISK_BLOCKS,
  MODES,
  SEQUENCE,
  finalVerdict,
  maxCrash,
  redo,
  simulate,
  verdict,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('crash consistency', () => {
  it('classifies the three home blocks', () => {
    expect(verdict({ inode: false, bitmap: false, data: false })).toBe('old');
    expect(verdict({ inode: false, bitmap: false, data: true })).toBe('old');
    expect(verdict({ inode: true, bitmap: false, data: false })).toBe('dangling');
    expect(verdict({ inode: true, bitmap: false, data: true })).toBe('dangling');
    expect(verdict({ inode: false, bitmap: true, data: false })).toBe('leak');
    expect(verdict({ inode: true, bitmap: true, data: false })).toBe('garbage');
    expect(verdict({ inode: true, bitmap: true, data: true })).toBe('new');
  });
  it('without a journal, crashes leave dangling inodes, leaks (fixed by fsck) or undetectable garbage', () => {
    expect(finalVerdict('none', 0)).toBe('old');
    // inode only → fsck marks the bitmap → metadata agrees but data was never written
    expect(finalVerdict('none', 1)).toBe('garbage');
    // inode + bitmap, no data → fsck is blind
    expect(finalVerdict('none', 2)).toBe('garbage');
    expect(finalVerdict('none', 3)).toBe('new');
    const t = simulate('none', 1);
    expect(t.some((s) => s.narration.key === 'fsck.dangling')).toBe(true);
    expect(t.find((s) => s.state.recoveryReads !== null)!.state.recoveryReads).toBe(DISK_BLOCKS);
  });
  it('with a journal every crash point ends all-or-nothing', () => {
    for (let c = 0; c <= maxCrash('journal'); c++) {
      const v = finalVerdict('journal', c);
      expect(['old', 'new'], `crash ${c}`).toContain(v);
      expect(v).toBe(c >= 5 ? 'new' : 'old'); // the commit record is step 5
    }
  });
  it('journal recovery reads only the log; replay is used exactly when a commit record exists', () => {
    const early = simulate('journal', 4);
    expect(early.some((s) => s.narration.key === 'rec.discard')).toBe(true);
    const late = simulate('journal', 6);
    expect(late.some((s) => s.narration.key === 'rec.replay')).toBe(true);
    const reads = late.find((s) => s.state.recoveryReads !== null)!.state.recoveryReads!;
    expect(reads).toBeLessThan(DISK_BLOCKS);
  });
  it('clamps the crash point and never throws', () => {
    for (const m of MODES) {
      expect(simulate(m, -5)).toBeTruthy();
      expect(simulate(m, 999).at(-1)!.narration.key).toBe('end.complete');
      expect(simulate(m, NaN).at(-1)!.narration.key).toBe('end.complete');
    }
    expect(SEQUENCE.journal).toHaveLength(9);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.mode, p.crash)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    for (const m of MODES)
      for (let c = 0; c <= maxCrash(m); c++)
        for (const step of simulate(m, c)) {
          expect(keys.has(step.narration.key), `${m}:${c}:${step.narration.key}`).toBe(true);
        }
  });
  it('the opening step marks the function, not TxBegin; recovery marks scan, replay and discard apart', () => {
    for (let crash = 0; crash <= maxCrash('journal'); crash++) {
      const t = simulate('journal', crash);
      expect(t[0]!.marks).toEqual(['init']);
      const by = (k: string) => t.find((st) => st.narration.key === k)?.marks;
      if (by('rec.scan')) expect(by('rec.scan')).toEqual(['rec-scan']);
      if (by('rec.replay')) expect(by('rec.replay')).toEqual(['replay']);
      if (by('rec.discard')) expect(by('rec.discard')).toEqual(['discard']);
    }
    const line = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 1]!;
    expect(line('init')).toContain('append_journaled');
    expect(line('replay')).toContain('log_replay_to_home');
    expect(line('discard')).toContain('log_discard');
  });

  it('ordered mode never leaves garbage; writeback can after the commit (S-fs-implementation-10)', () => {
    expect(SEQUENCE.ordered.indexOf('o.data')).toBeLessThan(SEQUENCE.ordered.indexOf('j.commit'));
    for (let c = 0; c <= maxCrash('ordered'); c++) {
      const v = finalVerdict('ordered', c);
      expect(v, `ordered crash ${c}`).toBe(c >= 5 ? 'new' : 'old'); // commit is step 5
    }
    const wb = (c: number) => finalVerdict('writeback', c);
    for (let c = 0; c <= 3; c++) expect(wb(c), `writeback crash ${c}`).toBe('old');
    // committed but the flusher has not written the data yet: replay exposes the old block
    for (const c of [4, 5, 6]) {
      expect(wb(c), `writeback crash ${c}`).toBe('garbage');
      const t = simulate('writeback', c);
      expect(t.some((s) => s.narration.key === 'rec.replayWriteback')).toBe(true);
      expect(t.at(-1)!.narration.key).toBe('end.garbageWriteback');
    }
    expect(wb(7)).toBe('new');
    expect(simulate('writeback', 7).some((s) => s.narration.key === 'rec.replayWritebackOk')).toBe(
      true,
    );
    expect(simulate('ordered', 6).some((s) => s.narration.key === 'rec.replayOrdered')).toBe(true);
    // metadata-only modes log no data block, and recovery reads only their records
    for (const m of ['ordered', 'writeback'] as const)
      for (let c = 0; c <= maxCrash(m); c++)
        for (const s of simulate(m, c)) expect(s.state.log).not.toContain('data');
  });

  it('the redo note says whether the log can fix everything (S-fs-implementation-10)', () => {
    expect(
      redo({
        home: { inode: true, bitmap: false, data: true },
        log: ['inode', 'bitmap', 'commit'],
      }),
    ).toBe('full');
    expect(
      redo({
        home: { inode: true, bitmap: true, data: false },
        log: ['inode', 'bitmap', 'commit'],
      }),
    ).toBe('meta');
    expect(
      redo({ home: { inode: true, bitmap: false, data: false }, log: ['inode', 'bitmap'] }),
    ).toBeNull();
    expect(redo({ home: { inode: true, bitmap: true, data: true }, log: ['commit'] })).toBeNull();
    // writeback mid-checkpoint: inode home, bitmap not, data not logged
    const mid = simulate('writeback', 5).find((s) => s.narration.key === 'step.c.inode')!.state;
    expect(redo(mid)).toBe('meta');
    const midJ = simulate('journal', 6).find((s) => s.narration.key === 'step.c.inode')!.state;
    expect(redo(midJ)).toBe('full');
  });

  it('every new mode step has its own code mark on the right line (S-fs-implementation-10)', () => {
    const line = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 1]!;
    expect(simulate('ordered', 1)[1]!.marks).toEqual(['ord-data']);
    expect(line('ord-data')).toMatch(/write_block\(u->data_blk\).*data first/);
    expect(simulate('writeback', 7)[7]!.marks).toEqual(['wb-data']);
    expect(line('wb-data')).toMatch(/write_block\(u->data_blk\).*flusher/);
    const above = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 2]!;
    expect(above('ord-data')).toContain('DATA_ORDERED');
    expect(above('wb-data')).toContain('DATA_WRITEBACK');
    expect(above('log-data')).toContain('DATA_JOURNAL');
    expect(above('ckpt-data')).toContain('DATA_JOURNAL');
    for (const m of ['ordered', 'writeback'] as const) {
      const marks = new Set(simulate(m, maxCrash(m)).flatMap((s) => s.marks));
      expect(marks.has('log-data')).toBe(false);
      expect(marks.has('ckpt-data')).toBe(false);
    }
  });

  it('the recovery scan counts the log records as n (phase 4 plural)', () => {
    for (let crash = 1; crash <= 8; crash++)
      for (const st of simulate('journal', crash))
        if (st.narration.key === 'rec.scan')
          expect(st.narration.params?.n).toBe(st.state.recoveryReads);
  });
});

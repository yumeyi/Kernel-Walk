import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { maxCrash, simulate } from './engine';

/** The marks of the update steps of a run that does not crash. */
const updateMarks = (trace: ReturnType<typeof simulate>) =>
  trace.filter((s) => typeof s.narration.params?.n === 'number').map((s) => s.marks?.[0]);

describe('journaling: the conventions match the engine', () => {
  it('3 in-place steps without a journal, 9 with data=journal, 8 in the metadata-only modes', () => {
    quoted('fs-implementation/journaling/conventions.en.mdx', '9 steps');
    expect(updateMarks(simulate('none', maxCrash('none')))).toEqual([
      'write-inode',
      'write-bitmap',
      'write-data',
    ]);
    // begin, 3 log writes, commit, 3 checkpoint writes, log free
    expect(updateMarks(simulate('journal', maxCrash('journal')))).toEqual([
      'log',
      'log-inode',
      'log-bitmap',
      'log-data',
      'commit',
      'ckpt-inode',
      'ckpt-bitmap',
      'ckpt-data',
      'free',
    ]);
    for (const mode of ['ordered', 'writeback'] as const) {
      const marks = updateMarks(simulate(mode, maxCrash(mode)));
      expect(marks, mode).toHaveLength(8);
      // the data block is written once, to its home location, never logged or checkpointed
      expect(
        marks.filter((m) => m?.endsWith('data')),
        mode,
      ).toHaveLength(1);
      expect(marks, mode).not.toContain('log-data');
    }
  });
});

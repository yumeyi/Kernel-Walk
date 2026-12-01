import { describe, expect, it } from 'vitest';
import { code } from './code';
import { freeSlots, simulate, type Action, type LfsState } from './engine';

describe('cow-log-structured-fs code panel', () => {
  it('copies only the leaf from new_leaf; inner nodes are read from disk (Fix5 A1)', () => {
    expect(code.code).toContain('depth == 0 ? *new_leaf : read_node(blk)');
    expect(code.code).not.toContain('new_leaf ? *new_leaf');
  });

  it('the cleaner re-appends block contents and updates the imap (Fix5 A1)', () => {
    const body = code.code.slice(code.code.indexOf('void clean_one_segment'));
    expect(body).toContain('read_slot(live[i], data[i])');
    expect(body).toContain('lfs_write(file[i], blk[i], data[i])');
  });

  it('Fix8: like the engine, the cleaner frees the segment before re-appending', () => {
    // The engine cleans a completely full log: it needs no free slot, because the freed segment
    // takes the live blocks back. Appending first (Fix5's code order) could not do that.
    // fill the 4 free segments; each ends with a block that is not written again, so every segment
    // keeps a live block and the cleaner has to move data
    const w = (target: string): Action => ({ kind: 'write', target });
    const writes = ['f2.0', 'f2.1', 'f3.0', 'f3.1'].flatMap((last) => [
      w('f1.0'),
      w('f1.0'),
      w('f1.0'),
      w(last),
    ]);
    const before = simulate(writes, 'lfs').at(-1)!.state as LfsState;
    expect(freeSlots(before)).toEqual([]);
    const cleaned = simulate([...writes, { kind: 'clean' }], 'lfs').at(-1)!;
    expect(cleaned.narration.key).toBe('lfs.clean');
    expect((cleaned.narration.params as { moved: number }).moved).toBeGreaterThan(0);
    const body = code.code.slice(code.code.indexOf('void clean_one_segment'));
    expect(body.indexOf('read_slot')).toBeLessThan(body.indexOf('free_segment'));
    expect(body.indexOf('free_segment')).toBeLessThan(body.indexOf('lfs_write'));
  });
});

import { describe, expect, it } from 'vitest';
import { code } from './code';
import { codeMarks, FIELDS, SAMPLE_ORDER, SAMPLES } from './model';

describe('file-concept', () => {
  it('the type row highlights only the branch this sample takes (Fix4 L-fs-interface-02)', () => {
    const lines = code.code.split('\n');
    const macro = {
      regular: 'S_ISREG',
      directory: 'S_ISDIR',
      symlink: 'S_ISLNK',
      device: 'S_ISBLK',
    };
    for (const s of SAMPLE_ORDER) {
      const marks = codeMarks('type', s);
      const hit = marks.flatMap((m) => code.marks[m] ?? []);
      expect(hit, s).toHaveLength(1);
      expect(lines[hit[0]! - 1]).toContain(macro[s]);
      expect(SAMPLES[s].values.type).toBeDefined();
    }
    expect(codeMarks(null, 'regular')).toEqual([]);
    expect(codeMarks('size', 'device')).toEqual(['size']);
  });

  it('the name row is described in the reader’s language, not as a code member (Fix4 L-fs-interface-01)', () => {
    const m = FIELDS.name.member;
    expect(typeof m).toBe('object');
    if (typeof m === 'object') expect(m['zh-TW']).toContain('目錄項目');
  });
});

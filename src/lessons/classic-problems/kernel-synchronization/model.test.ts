import { describe, expect, it } from 'vitest';
import { code } from './code';
import { ADVICE, CONTEXTS, MECHS, PARTS } from './model';
import { PRESETS } from './presets';

const marks = new Set(Object.keys(code.marks));

describe('kernel-synchronization model', () => {
  it('every stage has a highlighted code line and ids are unique', () => {
    const ids = MECHS.flatMap((m) => PARTS[m].map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(marks.has(id), id).toBe(true);
  });

  it('every guided question points at an existing stage of its mechanism', () => {
    for (const p of PRESETS)
      expect(
        PARTS[p.mech].some((x) => x.id === p.select),
        p.id,
      ).toBe(true);
  });

  it('every context has advice, and linked mechanisms exist', () => {
    for (const c of CONTEXTS) {
      const a = ADVICE[c];
      expect(a.tool.en.length).toBeGreaterThan(0);
      if (a.mech) expect(MECHS).toContain(a.mech);
    }
  });
});

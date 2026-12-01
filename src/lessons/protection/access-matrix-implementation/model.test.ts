import { describe, expect, it } from 'vitest';
import { COMPARE, IMPLS, MATRIX, QUESTIONS, TOURS, cost, examined, groupsOf } from './model';

describe('access matrix implementations', () => {
  it('every implementation stores the same number of cells (8) except lock-and-key locks', () => {
    const cells = Object.values(MATRIX).reduce((n, row) => n + Object.keys(row).length, 0);
    expect(cells).toBe(8);
    expect(cost('global', 'who').total).toBe(cells);
    expect(cost('acl', 'who').total).toBe(cells);
    expect(cost('caps', 'who').total).toBe(cells);
    // 7 locks (the printer lock is shared) + 8 keys
    expect(cost('lock', 'who').total).toBe(15);
  });

  it('ACLs answer “who” and “revoke” cheaply, capability lists answer “what” cheaply', () => {
    expect(cost('acl', 'who').examined).toBe(2);
    expect(cost('acl', 'what').examined).toBe(8);
    expect(cost('caps', 'what').examined).toBe(3);
    expect(cost('caps', 'who').examined).toBe(8);
    expect(cost('acl', 'revoke').examined).toBe(2);
    expect(cost('caps', 'revoke').examined).toBe(8);
    expect(cost('lock', 'revoke').examined).toBe(2);
    expect(cost('global', 'what').examined).toBe(8);
  });

  it('examined groups always exist and lock ids are unique', () => {
    for (const impl of IMPLS) {
      const ids = new Set(groupsOf(impl).map((g) => g.id));
      expect(ids.size).toBe(groupsOf(impl).length);
      for (const q of QUESTIONS) for (const id of examined(impl, q)) expect(ids.has(id)).toBe(true);
    }
    const all = groupsOf('lock').flatMap((g) => g.entries);
    expect(
      all.filter((e) => e.startsWith('L') && e.includes(':')).map((e) => e.split(':')[0]),
    ).toHaveLength(7);
  });

  it('tours and compare rows are well formed', () => {
    for (const t of TOURS) expect(IMPLS).toContain(t.impl);
    for (const r of COMPARE) for (const i of IMPLS) expect(r[i].en.length).toBeGreaterThan(0);
  });
});

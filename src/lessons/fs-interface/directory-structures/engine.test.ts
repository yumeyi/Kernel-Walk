import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  LIMITS,
  linkCount,
  listing,
  reachable,
  resolve,
  simulate,
  STRUCTURES,
  type Op,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import convEn from './conventions.en.mdx?raw';
import convZh from './conventions.zh-TW.mdx?raw';

const keys = (s: Parameters<typeof simulate>[0], ops: Op[]) =>
  simulate(s, ops).map((x) => x.narration.key);
const last = (s: Parameters<typeof simulate>[0], ops: Op[]) => simulate(s, ops).at(-1)!.state;

describe('directory structures', () => {
  it('single-level: names are global and there are no subdirectories', () => {
    const k = keys('single', [
      { op: 'create', path: '/a' },
      { op: 'create', path: '/a' },
      { op: 'mkdir', path: '/d' },
    ]);
    expect(k.slice(1)).toEqual(['step.create', 'step.nameClash', 'step.noSubdirs']);
  });

  it('two-level: same file name under different users is fine, nesting is not', () => {
    const k = keys('two', [
      { op: 'mkdir', path: '/u1' },
      { op: 'mkdir', path: '/u2' },
      { op: 'create', path: '/u1/f' },
      { op: 'create', path: '/u2/f' },
      { op: 'mkdir', path: '/u1/sub' },
      { op: 'create', path: '/f' },
    ]);
    expect(k.slice(1)).toEqual([
      'step.mkdir',
      'step.mkdir',
      'step.create',
      'step.create',
      'step.twoDepth',
      'step.twoFileDepth',
    ]);
  });

  it('tree: absolute and relative paths reach the same node; rmdir needs an empty directory', () => {
    const ops: Op[] = [
      { op: 'mkdir', path: '/usr' },
      { op: 'mkdir', path: '/usr/bin' },
      { op: 'create', path: '/usr/bin/ls' },
      { op: 'cd', path: '/usr' },
    ];
    const s = last('tree', ops);
    expect(resolve(s, 'bin/ls').id).toBe(resolve(s, '/usr/bin/ls').id);
    expect(resolve(s, 'bin/ls').id).not.toBeNull();
    expect(keys('tree', [...ops, { op: 'rm', path: '/usr/bin' }]).at(-1)).toBe('step.notEmpty');
    expect(keys('tree', [...ops, { op: 'link', path: '/x', target: '/usr' }]).at(-1)).toBe(
      'step.noLinks',
    );
  });

  it('acyclic: a link adds a name; the file dies with its last name; cycles are rejected', () => {
    const ops: Op[] = [
      { op: 'mkdir', path: '/p' },
      { op: 'create', path: '/p/f' },
      { op: 'link', path: '/l', target: '/p/f' },
    ];
    const s = last('acyclic', ops);
    expect(linkCount(s, resolve(s, '/l').id!)).toBe(2);
    expect(keys('acyclic', [...ops, { op: 'rm', path: '/p/f' }]).at(-1)).toBe('step.rmKept');
    expect(
      keys('acyclic', [...ops, { op: 'rm', path: '/p/f' }, { op: 'rm', path: '/l' }]).at(-1),
    ).toBe('step.rmFreed');
    expect(keys('acyclic', [...ops, { op: 'link', path: '/p/up', target: '/' }]).at(-1)).toBe(
      'step.cycle',
    );
    expect(keys('acyclic', [...ops, { op: 'link', path: '/p/self', target: '/p' }]).at(-1)).toBe(
      'step.cycle',
    );
  });

  it('general graph: removing the last outside name of a cycle leaks it until garbage collection', () => {
    const ops: Op[] = [
      { op: 'mkdir', path: '/a' },
      { op: 'mkdir', path: '/a/b' },
      { op: 'link', path: '/a/b/back', target: '/a' },
      { op: 'rm', path: '/a' },
    ];
    const t = simulate('general', ops);
    expect(t.at(-1)!.narration.key).toBe('step.rmLeak');
    expect(t.at(-1)!.state.unreachable).toHaveLength(2);
    // the count the narration names is the leaked nodes (phase 4 plural: `n` picks `.one`)
    expect(t.at(-1)!.narration.params).toMatchObject({ n: 2 });
    const kept = simulate('acyclic', [
      { op: 'create', path: '/f' },
      { op: 'link', path: '/l', target: '/f' },
      { op: 'rm', path: '/f' },
    ]).at(-1)!.narration;
    expect(kept).toMatchObject({ key: 'step.rmKept', params: { n: 1 } });
    expect(strings.en['step.rmKept.one']).toMatch(/1 other name keeps/);
    const after = last('general', [...ops, { op: 'gc' }]);
    expect(after.unreachable).toEqual([]);
    expect(Object.keys(after.nodes)).toEqual(['0']);
    expect(reachable(after).size).toBe(1);
  });

  it('long cyclic paths and junk input never throw and respect limits', () => {
    const ops: Op[] = [
      { op: 'mkdir', path: '/a' },
      { op: 'link', path: '/a/self', target: '/a' },
      { op: 'lookup', path: '/a' + '/self'.repeat(500) },
      { op: 'rm', path: '' },
      { op: 'cd', path: '/nope' },
      ...Array.from({ length: 200 }, (_, i): Op => ({ op: 'mkdir', path: `/d${i}` })),
    ];
    for (const s of STRUCTURES) {
      const t = simulate(s, ops);
      expect(t.length).toBeLessThanOrEqual(LIMITS.maxOps + 1);
      expect(Object.keys(t.at(-1)!.state.nodes).length).toBeLessThanOrEqual(LIMITS.maxNodes);
    }
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const k = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id, p.ops)) {
        expect(k.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('the opening step, refused operations and garbage collection walk nothing', () => {
    for (const p of PRESETS) {
      const t = simulate(p.id, p.ops);
      expect(t[0]!.state.walked, p.id).toEqual([]);
      for (const st of t)
        if (
          /^step\.(gc|gcNone)$/.test(st.narration.key) ||
          (st.marks ?? []).some((m) => m === 'reject' || m === 'fail')
        )
          expect(st.state.walked, `${p.id}: ${st.narration.key}`).toEqual([]);
    }
  });
});

describe('Fix4 directory-structures findings', () => {
  it('conventions say directory link counts leave out . and .. (L-fs-interface-33)', () => {
    expect(convEn).toMatch(/leaves out its own `\.` and each subdirectory's `\.\.`/);
    expect(convZh).toContain('不算目錄自己的 `.`');
  });

  it('Fix10 D10 / L-directory-structures-01: a non-empty directory cannot lose its last name in any structure', () => {
    // case 1: rm of a directory with a file in it is refused in tree, acyclic and general alike
    for (const st of ['tree', 'acyclic', 'general'] as const) {
      const t = simulate(st, [
        { op: 'mkdir', path: '/usr' },
        { op: 'mkdir', path: '/usr/bin' },
        { op: 'create', path: '/usr/bin/ls' },
        { op: 'rm', path: '/usr/bin' },
        { op: 'lookup', path: '/usr/bin/ls' },
      ]);
      expect(t.at(-2)!.narration.key).toBe('step.notEmpty');
      expect(t.at(-1)!.narration.key).not.toBe('step.notFound');
    }
    // case 2: a cycle inside the subtree used to be “freed” while 2 nodes leaked
    const ops: Op[] = [
      { op: 'mkdir', path: '/a' },
      { op: 'mkdir', path: '/a/b' },
      { op: 'mkdir', path: '/a/b/c' },
      { op: 'link', path: '/a/b/c/x', target: '/a/b' },
      { op: 'rm', path: '/a' },
    ];
    const t = simulate('general', ops);
    expect(t.at(-1)!.narration.key).toBe('step.notEmpty');
    expect(t.at(-1)!.state.unreachable).toEqual([]);
    // and whenever rm says “freed”, nothing is left unreachable
    for (const st of STRUCTURES)
      for (const p of PRESETS)
        for (const step of simulate(st, p.ops))
          if (step.narration.key === 'step.rmFreed') expect(step.state.unreachable).toEqual([]);
  });
});

describe('Fix16 directory-structures findings', () => {
  const run = (id: string) => simulate(id as never, PRESETS.find((p) => p.id === id)!.ops);

  it('M-U21-01: a walk lights the rows it went through, not where a node was first listed', () => {
    const a = run('acyclic');
    expect(a[4]!.narration.key).toBe('step.link');
    expect(a[4]!.state.walked).toEqual(['/home', '/home/report.txt']);
    expect(a[5]!.narration.key).toBe('step.lookupAbs');
    expect(a[5]!.state.walked).toEqual(['', '/home', '/home/report.txt']);
    expect(a[5]!.state.walked).not.toContain('/proj/report.txt');
    const g = run('general');
    expect(g[3]!.state.walked).toEqual(['/a/b', '/a/b/back']);
    // back/ is shown again and not expanded: the walk stops there
    expect(g[4]!.state.walked).toEqual(['', '/a', '/a/b', '/a/b/back']);
  });

  it('M-U21-01: every walked key is a row on screen', () => {
    for (const p of PRESETS)
      for (const st of simulate(p.id, p.ops)) {
        const keys = new Set(listing(st.state).map((r) => r.key));
        for (const k of st.state.walked) expect(keys.has(k), `${p.id}: ${k}`).toBe(true);
      }
  });

  it('L-U21-V-01: a successful cd lights the return line like a lookup', () => {
    const t = run('tree');
    const cd = t.find((st) => st.narration.key === 'step.cd')!;
    expect(cd.marks).toEqual(['start', 'walk', 'found']);
    expect(cd.state.walked).toEqual(['', '/usr']);
  });
});

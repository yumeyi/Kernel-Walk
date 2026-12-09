import { describe, expect, it } from 'vitest';
import { code } from './code';
import { follow, LIMITS, NAMES, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (a: Action[]) => simulate(a).at(-1)!;
const keyOf = (a: Action[]) => last(a).narration.key;

describe('links', () => {
  it('a hard link adds a name to the same inode; the file lives until the last name goes', () => {
    const s = last([{ kind: 'create' }, { kind: 'ln', src: 'a' }]).state;
    expect(s.inodes).toEqual([{ ino: 101, links: 2, version: 1 }]);
    expect(keyOf([{ kind: 'create' }, { kind: 'ln', src: 'a' }, { kind: 'rm', src: 'a' }])).toBe(
      'step.rmKept',
    );
    const gone = last([
      { kind: 'create' },
      { kind: 'ln', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'rm', src: 'b' },
    ]);
    expect(gone.narration.key).toBe('step.rmFreed');
    expect(gone.state.inodes).toHaveLength(0);
  });

  it('writes are visible through every hard link but not through a copy', () => {
    const s = last([
      { kind: 'create' },
      { kind: 'ln', src: 'a' },
      { kind: 'cp', src: 'a' },
      { kind: 'write', src: 'b' },
    ]).state;
    expect(s.inodes.map((i) => i.version)).toEqual([2, 1]);
  });

  it('removing the target leaves a dangling symbolic link; the link itself costs no link count', () => {
    const base: Action[] = [{ kind: 'create' }, { kind: 'lns', src: 'a' }];
    expect(last(base).state.inodes[0]!.links).toBe(1);
    expect(keyOf([...base, { kind: 'cat', src: 'b' }])).toBe('step.catSym');
    const t = last([...base, { kind: 'rm', src: 'a' }]);
    expect(t.narration.key).toBe('step.rmFreedDangling');
    expect(follow(t.state, 'b').outcome).toBe('dangling');
  });

  it('counts only symbolic links that this rm newly breaks, whether or not the inode survives', () => {
    // a (file), b = hard link to a, c -> a: removing a keeps the inode but breaks c.
    const kept = last([
      { kind: 'create' },
      { kind: 'ln', src: 'a' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
    ]);
    expect(kept.narration.key).toBe('step.rmKeptDangling');
    // the dangling count is `n` (phase 4 plural: 1 picks the singular sentence), links left apart
    expect(kept.narration.params).toMatchObject({ n: 1, links: 1 });
    // A link that was already dangling is not counted again.
    // a, b files; c -> a. rm a breaks c; a later rm b must not count c again.
    const again = last([
      { kind: 'create' },
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'rm', src: 'b' },
    ]);
    expect(again.narration.key).toBe('step.rmFreed');
    expect(again.narration.params?.n).toBe(0);
  });

  it('mv breaks symbolic links but not hard links', () => {
    const s = last([
      { kind: 'create' },
      { kind: 'ln', src: 'a' },
      { kind: 'lns', src: 'a' },
      { kind: 'mv', src: 'a' },
    ]).state;
    const byName = (n: string) => follow(s, n).outcome;
    expect(byName('b')).toBe('ok');
    expect(byName('c')).toBe('dangling');
  });

  it('detects symbolic link loops instead of spinning', () => {
    const t = last([
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'lns', src: 'b' },
      { kind: 'cat', src: 'b' },
    ]);
    expect(t.narration.key).toBe('step.catLoop');
    expect(t.state.result!.outcome).toBe('loop');
  });

  it('refuses sensibly when out of names, on unknown entries and on junk; respects LIMITS', () => {
    const fill: Action[] = Array.from({ length: NAMES.length + 1 }, () => ({ kind: 'create' }));
    expect(keyOf(fill)).toBe('step.full');
    expect(keyOf([{ kind: 'rm', src: 'zzz' }])).toBe('step.nosrc');
    expect(keyOf([{ kind: 'create' }, { kind: 'lns', src: 'a' }, { kind: 'ln', src: 'b' }])).toBe(
      'step.lnSym',
    );
    const junk: Action[] = Array.from({ length: 300 }, (_, i) => ({
      kind: 'lns',
      src: NAMES[i % 8]!,
    }));
    expect(simulate(junk)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('the inode box does not say “1 links”', () => {
    expect(strings.en['svg.inodeInfo']).not.toMatch(/\{links\} links/);
  });
});

describe('Fix4 links findings', () => {
  const lineOf = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 1]!;

  it('cat highlights the outcome it narrates, not an ENOENT comment (M-fs-interface-20)', () => {
    expect(lineOf('read')).not.toMatch(/ENOENT/);
    const ok = last([{ kind: 'create' }, { kind: 'lns', src: 'a' }, { kind: 'cat', src: 'b' }]);
    expect(ok.marks).toEqual(['read', 'read-ok']);
    const loop = PRESETS.find((p) => p.id === 'loop')!;
    const t = simulate(loop.actions);
    for (const x of t)
      if (x.narration.key === 'step.catLoop' || x.narration.key === 'step.catDangling')
        expect(x.marks).toEqual(['read', 'read-fail']);
    expect(lineOf('read-fail')).toMatch(/ENOENT.*ELOOP/);
  });

  it('write through a dangling symlink creates the target (O_CREAT), and the link works again (M-fs-interface-21)', () => {
    const acts: Action[] = [
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'write', src: 'b' },
    ];
    const w = last(acts);
    expect(w.narration.key).toBe('step.writeCreate');
    expect(w.state.entries.find((e) => e.name === 'a')).toMatchObject({ kind: 'hard' });
    expect(follow(w.state, 'b').outcome).toBe('ok');
    expect(keyOf([...acts, { kind: 'cat', src: 'b' }])).toBe('step.catSym');
    for (const loc of ['en', 'zh-TW'] as const)
      expect(strings[loc]['step.writeCreate']).toMatch(
        /O_CREAT[\s\S]*ENOENT[\s\S]*O_NOFOLLOW[\s\S]*protected_symlinks/,
      );
  });

  it('rm in a chain of symlinks does not say the indirect ones pointed at the name (L-fs-interface-30)', () => {
    const t = last([
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'lns', src: 'b' },
      { kind: 'lns', src: 'c' },
      { kind: 'rm', src: 'b' },
    ]);
    expect(t.narration.params?.n).toBe(2);
    expect(strings.en['step.rmSymDangling']).toContain('directly or through other links');
    expect(strings['zh-TW']['step.rmKeptDangling']).toContain('直接或經由其他連結');
  });

  it('Fix10 U10-2: a new name that a dangling symbolic link stored is narrated as reviving it', () => {
    const byCreate = simulate([
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'create' },
      { kind: 'cat', src: 'b' },
    ]);
    expect(byCreate[3]!.narration.key).toBe('step.rmFreedDangling');
    expect(byCreate[4]!.narration).toMatchObject({
      key: 'step.createRevive',
      params: { name: 'a' },
    });
    expect(byCreate[5]!.narration.key).toBe('step.catSym');
    const byMv = simulate([
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'mv', src: 'a' },
      { kind: 'mv', src: 'c' },
    ]);
    expect(byMv[3]!.narration.key).toBe('step.mv');
    expect(byMv[4]!.narration).toMatchObject({
      key: 'step.mvNoLinksRevive',
      params: { name: 'a' },
    });
    // nothing dangled before: the plain sentence
    expect(simulate([{ kind: 'create' }, { kind: 'create' }])[2]!.narration.key).toBe(
      'step.create',
    );
    for (const locale of ['en', 'zh-TW'] as const)
      for (const k of ['create', 'ln', 'lns', 'cp', 'mv', 'mvNoLinks'] as const)
        expect(strings[locale][`step.${k}Revive`].startsWith(strings[locale][`step.${k}`])).toBe(
          true,
        );
  });
});

describe('Fix16 links findings', () => {
  it('L-U21-01: a third hard link does not say “both names”', () => {
    const t = simulate([{ kind: 'create' }, { kind: 'ln', src: 'a' }, { kind: 'ln', src: 'a' }]);
    expect(t.at(-1)!.narration).toMatchObject({ key: 'step.ln', params: { n: 3 } });
    for (const k of ['step.ln', 'step.lnRevive'] as const) {
      expect(strings.en[k]).not.toMatch(/\bboth\b/);
      expect(strings['zh-TW'][k]).not.toContain('兩個名稱');
    }
  });

  it('L-U21-02: mv counts only links it newly breaks, and says when the renamed link loops', () => {
    // c → b → a; a renamed (b, c dangle); then b renamed onto the free name a: a → "a"
    const chain = simulate([
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'lns', src: 'b' },
      { kind: 'mv', src: 'a' },
      { kind: 'mv', src: 'b' },
    ]);
    expect(chain[4]!.narration).toMatchObject({ key: 'step.mv', params: { n: 2 } });
    expect(chain[5]!.narration.key).toBe('step.mvStaleLoop');
    expect(follow(chain[5]!.state, 'a').outcome).toBe('loop');
    // b → a; a removed; b renamed onto a: no link stored b, but the renamed one loops
    const self = simulate([
      { kind: 'create' },
      { kind: 'lns', src: 'a' },
      { kind: 'rm', src: 'a' },
      { kind: 'mv', src: 'b' },
    ]);
    expect(self.at(-1)!.narration.key).toBe('step.mvLoop');
    // one link broken: the .one sentence exists in English
    const one = simulate([{ kind: 'create' }, { kind: 'lns', src: 'a' }, { kind: 'mv', src: 'a' }]);
    expect(one.at(-1)!.narration).toMatchObject({ key: 'step.mv', params: { n: 1 } });
    expect(strings.en['step.mv.one']).toContain('1 symbolic link that led');
  });

  it('L-U21-03: zh says nothing about “它們” for a count that can be one', () => {
    for (const k of ['step.rmFreedDangling', 'step.rmSymDangling', 'step.rmKeptDangling'] as const)
      expect(strings['zh-TW'][k]).not.toMatch(/它們|這些/);
  });
});

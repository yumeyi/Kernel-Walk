import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, MODES, NFS_TIMEOUT, simulate, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { translate } from '@/i18n/locales';

const o = (client: 'A' | 'B'): Action => ({ kind: 'open', client });
const r = (client: 'A' | 'B'): Action => ({ kind: 'read', client });
const w = (client: 'A' | 'B'): Action => ({ kind: 'write', client });
const c = (client: 'A' | 'B'): Action => ({ kind: 'close', client });
const tick: Action = { kind: 'tick' };
const run = (m: Mode, a: Action[]) => simulate(m, a).at(-1)!.state;
const preset = (id: string) => PRESETS.find((p) => p.id === id)!.actions;

describe('NFS vs AFS caching', () => {
  it('NFS: a cached read within the timeout can be stale; after it expires the client revalidates', () => {
    const t = simulate('nfs', preset('stale'));
    const reads = t.filter((s) => s.narration.key.startsWith('step.nfsRead'));
    expect(reads.map((s) => s.narration.key)).toEqual([
      'step.nfsReadCached',
      'step.nfsReadStale',
      'step.nfsReadFetch',
    ]);
    const f = t.at(-1)!.state;
    expect(f.staleReads).toBe(1);
    expect(f.lastRead).toMatchObject({ client: 'B', version: 2, stale: false });
  });

  it('NFS timeout is exact: stale at timeout−1 ticks, fresh at timeout ticks', () => {
    const base = [o('A'), o('B'), w('A'), c('A')];
    const staleRun = run('nfs', [...base, ...Array(NFS_TIMEOUT - 1).fill(tick), r('B')]);
    expect(staleRun.lastRead!.stale).toBe(true);
    const freshRun = run('nfs', [...base, ...Array(NFS_TIMEOUT).fill(tick), r('B')]);
    expect(freshRun.lastRead!.stale).toBe(false);
  });

  it('NFS: revalidation keeps unsent local writes, and reading them is not a stale read', () => {
    for (const m of MODES) {
      const t = simulate(m, [o('A'), w('A'), tick, tick, tick, r('A')]);
      const f = t.at(-1)!.state;
      expect(f.staleReads).toBe(0);
      expect(f.lastRead).toMatchObject({ client: 'A', stale: false });
      // NFS still checks the attributes once the trust period is over (1 message)
      expect(t.at(-1)!.narration.key).toBe(m === 'nfs' ? 'step.readOwnCheck' : 'step.readOwn');
    }
    expect(run('nfs', [o('A'), w('A'), tick, tick, tick, r('A'), c('A')]).server).toBe(2);
  });

  it('AFS: an open file keeps its version (session semantics) until it is reopened', () => {
    const t = simulate('afs', preset('stale'));
    expect(t.at(-1)!.state.staleReads).toBe(2); // read after A’s close, and after the ticks: still stale
    const f = run('afs', [...preset('stale'), c('B'), o('B'), r('B')]);
    expect(f.lastRead).toMatchObject({ version: 2, stale: false });
  });

  it('AFS: closing a modified file breaks other clients’ callbacks; the server remembers who holds one', () => {
    const f = run('afs', [o('A'), o('B'), w('A'), c('A')]);
    expect(f.callbacks).toEqual(['A']);
    expect(f.clients.B.callback).toBe(false);
    // The writer now holds the callback for the version it just stored, consistent with the server.
    expect(f.clients.A.callback).toBe(true);
    expect(f.clients.B.cache).toBe(1);
    // 2 fetches + 1 store + 1 callback break
    expect(f.messages).toBe(4);
  });

  // Fix4 phase 4 (plural, punctuation class): one broken callback reads in the singular, and the
  // holders are an array the locale joins.
  it('breaking one callback reads in the singular', () => {
    const close = simulate('afs', [o('A'), o('B'), w('A'), c('A')]).at(-1)!.narration;
    expect(close.key).toBe('step.afsCloseBreak');
    expect(close.params?.who).toEqual(['B']);
    expect(translate(strings.en, close.key, close.params)).toContain(
      'callback of B (1 message): its',
    );
  });

  it('NFS keeps no client state on the server', () => {
    for (const p of PRESETS) expect(run('nfs', p.actions).callbacks).toEqual([]);
  });

  it('read-only workloads: AFS needs one fetch, NFS asks again at every open and every timeout', () => {
    const reads = preset('reads');
    expect(run('afs', reads).messages).toBe(1);
    // NFS: open(2) + expiry check (1) + second open (1) = 4
    expect(run('nfs', reads).messages).toBe(4);
  });

  it('versions only come from writes; closing without writing sends nothing', () => {
    const f = run('nfs', [o('A'), r('A'), c('A')]);
    expect(f.server).toBe(1);
    expect(f.messages).toBe(2);
  });

  it('invalid requests change nothing and nothing throws; the action limit is respected', () => {
    for (const m of MODES) {
      const before = run(m, []);
      for (const a of [r('A'), w('B'), c('A'), { kind: 'open', client: 'Z' }] as Action[])
        expect(run(m, [a])).toEqual(before);
      expect(run(m, [o('A'), o('A')])).toEqual(run(m, [o('A')]));
      const many: Action[] = Array.from(
        { length: 300 },
        (_, i) => [o('A'), w('A'), c('A'), o('B'), r('B'), tick][i % 6]!,
      );
      expect(simulate(m, many)).toHaveLength(LIMITS.maxActions + 1);
    }
  });

  it('every preset step emits valid strings keys and code marks in both modes', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const m of MODES)
      for (const p of PRESETS)
        for (const step of simulate(m, p.actions)) {
          expect(keys.has(step.narration.key), `${m}/${p.id}:${step.narration.key}`).toBe(true);
          for (const mark of step.marks ?? [])
            expect(code.marks[mark], `${m}/${p.id}:${mark}`).toBeDefined();
        }
  });
});

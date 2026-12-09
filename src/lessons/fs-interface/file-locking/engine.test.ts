import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, simulate, statusOf, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

const run = (a: Action[], mode: Mode = 'advisory') => simulate(a, mode).at(-1)!.state;
const lock = (proc: number, l: 'shared' | 'exclusive'): Action => ({ kind: 'lock', proc, lock: l });

describe('file locking', () => {
  it('shared locks coexist; an exclusive request waits and is granted after the last release', () => {
    const s = run([lock(0, 'shared'), lock(1, 'shared'), lock(2, 'exclusive')]);
    expect(s.holders).toHaveLength(2);
    expect(statusOf(s, 2)).toBe('waiting');
    const s2 = run([
      lock(0, 'shared'),
      lock(1, 'shared'),
      lock(2, 'exclusive'),
      { kind: 'unlock', proc: 0 },
    ]);
    expect(statusOf(s2, 2)).toBe('waiting');
    const s3 = run([
      lock(0, 'shared'),
      lock(1, 'shared'),
      lock(2, 'exclusive'),
      { kind: 'unlock', proc: 0 },
      { kind: 'unlock', proc: 1 },
    ]);
    expect(statusOf(s3, 2)).toBe('exclusive');
  });

  it('waiters are granted in FIFO order and a blocked process cannot act', () => {
    const s = run([
      lock(0, 'exclusive'),
      lock(1, 'shared'),
      lock(2, 'shared'),
      { kind: 'read', proc: 1 },
      { kind: 'unlock', proc: 0 },
    ]);
    expect(s.holders.map((h) => h.proc)).toEqual([1, 2]);
    const blocked = simulate(
      [lock(0, 'exclusive'), lock(1, 'shared'), { kind: 'write', proc: 1 }],
      'advisory',
    );
    expect(blocked.at(-1)!.narration.key).toBe('step.blocked');
    expect(blocked.at(-1)!.state.torn).toBe(false);
  });

  it('advisory locks do not stop plain writes; mandatory locks do', () => {
    const acts: Action[] = [lock(0, 'exclusive'), { kind: 'write', proc: 1 }];
    expect(run(acts, 'advisory').torn).toBe(true);
    const m = simulate(acts, 'mandatory');
    expect(m.at(-1)!.state.torn).toBe(false);
    expect(m.at(-1)!.narration.key).toBe('step.writeDenied');
  });

  it('converting a lock drops the old one first', () => {
    const s = run([lock(0, 'shared'), lock(1, 'shared'), lock(0, 'exclusive')]);
    expect(statusOf(s, 0)).toBe('waiting');
    expect(s.holders.map((h) => h.proc)).toEqual([1]);
  });
  it('downgrading exclusive → shared grants queued shared requests at once', () => {
    const t = simulate(
      [lock(0, 'exclusive'), lock(1, 'shared'), lock(2, 'shared'), lock(0, 'shared')],
      'advisory',
    );
    const s = t.at(-1)!.state;
    expect(s.waiters).toEqual([]);
    expect(s.holders.map((h) => h.proc).sort()).toEqual([0, 1, 2]);
    expect(t.at(-1)!.narration.key).toBe('step.convertSGrant');
    // the granted names are a list param, joined per locale (phase 4 punctuation)
    expect(t.at(-1)!.narration.params).toMatchObject({ who: ['B', 'C'] });
    // Fix16 L-U20-V-01: one flock(fd, LOCK_SH) call, granted or not: no LOCK_UN line
    expect(t.at(-1)!.marks).toEqual(['lock-sh']);
    const plain = simulate([lock(0, 'exclusive'), lock(0, 'shared')], 'advisory').at(-1)!;
    expect(plain.narration.key).toBe('step.convertS');
    expect(plain.marks).toEqual(['lock-sh']);
    const two = simulate(
      [lock(0, 'shared'), lock(1, 'shared'), { kind: 'write', proc: 2 }],
      'mandatory',
    ).at(-1)!.narration;
    expect(two).toMatchObject({ key: 'step.writeDenied', params: { who: ['A', 'B'] } });
  });
  it('a conversion that must wait drops the old lock and queues behind earlier waiters', () => {
    // A and B share; C queues for exclusive; A asks for exclusive: A's shared lock is dropped,
    // C is still blocked by B, so nobody new is granted.
    const s = run([
      lock(0, 'shared'),
      lock(1, 'shared'),
      lock(2, 'exclusive'),
      lock(0, 'exclusive'),
    ]);
    expect(s.waiters.map((w) => w.proc)).toEqual([2, 0]);
  });

  it('respects LIMITS and never throws on junk', () => {
    const junk: Action[] = Array.from({ length: 300 }, (_, i) =>
      i % 3 === 0 ? lock(i % 4, 'exclusive') : { kind: 'unlock', proc: i % 5 },
    );
    expect(simulate(junk, 'mandatory')).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions, p.mode)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
});

describe('Fix4 file-locking findings', () => {
  it('a read after the file was torn does not call the data consistent (M-fs-interface-08)', () => {
    const t = simulate(
      [
        lock(0, 'shared'),
        { kind: 'write', proc: 1 },
        { kind: 'unlock', proc: 0 },
        { kind: 'read', proc: 2 },
      ],
      'advisory',
    );
    expect(t.at(-1)!.narration.key).toBe('step.readTorn');
    for (const loc of ['en', 'zh-TW'] as const)
      expect(strings[loc]['step.readTorn']).not.toMatch(/data is consistent|資料是一致的/);
    expect(simulate([{ kind: 'read', proc: 2 }], 'advisory').at(-1)!.narration.key).toBe(
      'step.read',
    );
  });

  it('the lesson says queued waiters are granted head-of-line, unlike Linux flock (L-fs-interface-09)', () => {
    expect(contentEn).not.toContain('granted as soon as they no longer conflict');
    expect(contentEn).toContain('Linux `flock` differs');
    expect(contentZh).not.toContain('一旦不再衝突就被授予');
  });

  it('narration does not name flock() as the blocking call in mandatory mode (L-fs-interface-10)', () => {
    for (const k of ['step.waitS', 'step.waitX', 'step.blocked'] as const)
      for (const loc of ['en', 'zh-TW'] as const) expect(strings[loc][k]).not.toMatch(/flock/);
  });
});

describe('file-locking reachable narration (S-fs-interface-12)', () => {
  it('a request that has to wait never unblocks anyone, over every reachable lock state', () => {
    const acts: Action[] = [0, 1, 2].flatMap((proc): Action[] => [
      lock(proc, 'shared'),
      lock(proc, 'exclusive'),
      { kind: 'unlock', proc },
    ]);
    const seen = new Set<string>();
    const keys = new Set<string>();
    let frontier: Action[][] = [[]];
    while (frontier.length) {
      const next: Action[][] = [];
      for (const log of frontier) {
        const before = simulate(log, 'advisory').at(-1)!.state;
        for (const a of acts) {
          const step = simulate([...log, a], 'advisory').at(-1)!;
          keys.add(step.narration.key);
          if (/^step\.(convertWait|wait)/.test(step.narration.key)) {
            const gained = step.state.holders.filter(
              (h) => !before.holders.some((b) => b.proc === h.proc && b.lock === h.lock),
            );
            expect(gained).toEqual([]);
          }
          const id = JSON.stringify([step.state.holders, step.state.waiters]);
          if (!seen.has(id)) {
            seen.add(id);
            next.push([...log, a]);
          }
        }
      }
      frontier = next;
    }
    // every lock-request narration the engine can send is reached
    for (const k of ['step.convertWaitX', 'step.convertSGrant', 'step.waitS', 'step.waitX'])
      expect(keys).toContain(k);
  });
  it('Fix6: a new shared request bypasses a queued writer, as the text and conventions now say', () => {
    const actions: Action[] = [
      { kind: 'lock', proc: 0, lock: 'shared' },
      { kind: 'lock', proc: 1, lock: 'exclusive' },
      { kind: 'lock', proc: 2, lock: 'shared' },
    ];
    const end = simulate(actions, 'advisory').at(-1)!.state;
    expect(end.holders.map((h) => h.proc)).toEqual([0, 2]);
    expect(end.waiters.map((w) => w.proc)).toEqual([1]);
    expect(contentEn).toContain(
      'A *new* request, by contrast, is checked only against the current holders',
    );
    expect(contentZh).toContain('*新到*的要求只和目前的持有者比對');
  });
});

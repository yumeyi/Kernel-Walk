import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { code } from './code';
import {
  ARCHS,
  LIMITS,
  MISS_LIMIT,
  simulate,
  singlePointsOfFailure,
  type Action,
  type Arch,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (arch: Arch, a: Action[]) => simulate(arch, a).at(-1)!.state;
const tick: Action = { kind: 'tick' };
const fail = (node: number): Action => ({ kind: 'fail', node });

describe('distributed architectures', () => {
  it('client–server: the server is a single point of failure', () => {
    expect(singlePointsOfFailure('cs')).toEqual([0]);
    expect(run('cs', [fail(0)]).served).toBe(0);
    expect(run('cs', [fail(0), { kind: 'repair', node: 0 }]).served).toBe(4);
  });

  it('peer-to-peer: with each item on two peers, one failure loses nothing and two adjacent failures lose one item', () => {
    expect(singlePointsOfFailure('p2p')).toEqual([]);
    expect(run('p2p', [fail(2)]).served).toBe(5);
    expect(run('p2p', [fail(2), fail(4)]).served).toBe(5);
    expect(run('p2p', [fail(2), fail(3)]).served).toBe(4);
  });

  it('asymmetric cluster: an outage lasts until the standby misses the heartbeat limit', () => {
    expect(run('asym', [fail(0)]).served).toBe(0);
    let s = run('asym', [fail(0), tick]);
    expect(s).toMatchObject({ served: 0, missed: 1, active: 0 });
    s = run('asym', [fail(0), ...Array(MISS_LIMIT).fill(tick)]);
    expect(s).toMatchObject({ served: 4, active: 1, missed: 0 });
    expect(singlePointsOfFailure('asym')).toEqual([]);
  });

  it('asymmetric cluster: losing the standby is silent; losing both is a total outage; a repaired node can restart the service', () => {
    expect(run('asym', [fail(1)]).served).toBe(4);
    expect(run('asym', [fail(1), fail(0), tick, tick]).served).toBe(0);
    expect(run('asym', [fail(0), tick, tick, { kind: 'repair', node: 0 }]).active).toBe(1);
    expect(run('asym', [fail(1), fail(0), tick, tick, { kind: 'repair', node: 1 }])).toMatchObject({
      served: 4,
      active: 1,
    });
    expect(run('asym', [fail(0), { kind: 'repair', node: 0 }])).toMatchObject({
      served: 4,
      active: 0,
    });
  });

  it('symmetric cluster: undetected failures lose their users until a heartbeat, then capacity limits apply', () => {
    expect(run('sym', [fail(0)]).served).toBe(4);
    expect(run('sym', [fail(0), tick]).served).toBe(6);
    expect(run('sym', [fail(0), fail(1), tick]).served).toBe(3);
    expect(run('sym', [fail(0), fail(1), fail(2), tick]).served).toBe(0);
    expect(singlePointsOfFailure('sym')).toEqual([]);
  });

  it('invalid requests leave the state unchanged and never throw', () => {
    for (const arch of ARCHS) {
      const before = run(arch, []);
      for (const a of [fail(99), fail(-1), fail(1.5), { kind: 'repair', node: 0 }] as Action[])
        expect(run(arch, [a])).toEqual(before);
      const many: Action[] = Array.from({ length: 200 }, (_, i) =>
        i % 3 === 0 ? fail(i % 5) : i % 3 === 1 ? tick : { kind: 'repair', node: i % 5 },
      );
      expect(simulate(arch, many)).toHaveLength(LIMITS.maxActions + 1);
    }
  });

  it('served is always between 0 and the total, for every architecture and every preset', () => {
    for (const arch of ARCHS)
      for (const p of PRESETS)
        for (const step of simulate(arch, p.actions)) {
          expect(step.state.served).toBeGreaterThanOrEqual(0);
          expect(step.state.served).toBeLessThanOrEqual(step.state.total);
        }
  });

  it('every preset step emits valid strings keys and code marks under every architecture', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const arch of ARCHS)
      for (const p of PRESETS)
        for (const step of simulate(arch, p.actions)) {
          expect(keys.has(step.narration.key), `${arch}/${p.id}:${step.narration.key}`).toBe(true);
          for (const m of step.marks ?? [])
            expect(code.marks[m], `${arch}/${p.id}:${m}`).toBeDefined();
        }
  });
  it('says “Peers up: 1” rather than “1 peers are up”', () => {
    const t = simulate(
      'p2p',
      [0, 1, 2, 3].map((node) => ({ kind: 'fail', node }) as const),
    );
    expect(t.at(-1)!.narration.params?.n).toBe(1);
    expect(strings.en['step.fail.p2p']).not.toMatch(/\{n\} peers are/);
    expect(code.code).toContain('takes over');
  });

  // Fix4 L-distributed-systems-04: a failure that does lose an item said "One failed peer loses
  // nothing".
  it('p2p: a failure that loses an item says which peers held it', () => {
    const two = PRESETS.find((p) => p.id === 'two')!.actions;
    const t = simulate('p2p', two);
    const lost = t.find((s) => s.narration.key === 'step.fail.p2pLost')!;
    expect(lost.narration.params).toMatchObject({ node: 'P2', a: 'P1', pct: 80 });
    const both = simulate('p2p', [
      { kind: 'fail', node: 0 },
      { kind: 'fail', node: 2 },
      { kind: 'fail', node: 1 },
    ]).at(-1)!;
    expect(both.narration.key).toBe('step.fail.p2pLostTwo');
    expect(both.narration.params).toMatchObject({ a: 'P1', b: 'P3' });
    // a failure that loses nothing keeps the old sentence, and the service level only drops with a loss
    for (const step of simulate('p2p', two))
      if (step.narration.key === 'step.fail.p2p') expect(step.narration.params?.pct).toBe(100);
  });
  // Fix4 L-distributed-systems-05: every heartbeat branch lit only the loop header.
  it('heartbeat steps highlight the branch they take', () => {
    const marksOf = (arch: Parameters<typeof simulate>[0], acts: Parameters<typeof simulate>[1]) =>
      simulate(arch, acts).at(-1)!.marks;
    const failA = { kind: 'fail', node: 0 } as const;
    const tick = { kind: 'tick' } as const;
    expect(marksOf('asym', [failA, tick])).toEqual(['heartbeat', 'hb-missed']);
    expect(marksOf('asym', [failA, tick, tick])).toEqual(['heartbeat', 'hb-missed', 'hb-failover']);
    expect(marksOf('asym', [{ kind: 'fail', node: 1 }, failA, tick])).toEqual([
      'heartbeat',
      'hb-nostandby',
    ]);
    expect(marksOf('sym', [failA, tick])).toEqual(['heartbeat', 'hb-detect']);
    expect(marksOf('cs', [tick])).toEqual(['heartbeat', 'hb-none']);
    expect(marksOf('p2p', [tick])).toEqual(['heartbeat', 'hb-none']);
    const takeover = simulate('asym', PRESETS.find((p) => p.id === 'standby')!.actions).at(-1)!;
    expect(takeover.narration.key).toBe('step.repairTakeover');
    expect(takeover.marks).toEqual(['repair', 'repair-takeover']);
    for (const m of [
      'hb-missed',
      'hb-failover',
      'hb-nostandby',
      'hb-detect',
      'hb-none',
      'repair-takeover',
    ])
      expect(code.marks[m], m).toHaveLength(1);
  });
  // Fix4 L-distributed-systems-06: the preset name assumed the asymmetric cluster.
  it('preset names do not assume one architecture', () => {
    for (const p of PRESETS) expect(p.label.en, p.id).not.toMatch(/standby|active/i);
  });
  // Fix4 L-distributed-systems-07: heartbeats missed while the standby was down were counted.
  it('asym: only a live standby counts missed heartbeats', () => {
    const t = simulate('asym', [
      { kind: 'fail', node: 0 },
      { kind: 'fail', node: 1 },
      { kind: 'tick' },
      { kind: 'tick' },
    ]);
    expect(t.at(-1)!.state.missed).toBe(0);
    expect(strings.en['step.repairTakeover']).not.toMatch(/heartbeats have been missing/);
    // repaired while nobody serves: it starts the service right away
    const r = simulate('asym', [
      { kind: 'fail', node: 0 },
      { kind: 'fail', node: 1 },
      { kind: 'tick' },
      { kind: 'repair', node: 1 },
    ]).at(-1)!;
    expect(r.narration.key).toBe('step.repairTakeover');
    expect(r.state.active).toBe(1);
    expect(r.state.served).toBe(r.state.total);
    // the manual sequence from the audit: B never claims 2 missed heartbeats after seeing one
    const m = simulate('asym', [
      { kind: 'fail', node: 0 },
      { kind: 'fail', node: 1 },
      { kind: 'tick' },
      { kind: 'repair', node: 1 },
      { kind: 'tick' },
    ]).at(-1)!;
    expect(m.narration.key).toBe('step.tick');
  });
  // Fix4 L-distributed-systems-08: "after the third step" did not match the player's step 4.
  it('the Try this text points at step 4, where the asymmetric cluster has failed over', () => {
    expect(contentEn).toMatch(/at step 4/);
    expect(contentZh).toMatch(/看第 4 步/);
    const one = simulate('asym', PRESETS.find((p) => p.id === 'one')!.actions);
    expect(one[3]!.narration.key).toBe('step.failover');
  });
});

describe('Fix16 L-U27-01/02, L-U27-V-01: heartbeats and failures say whether service comes back', () => {
  const fail = (node: number): Action => ({ kind: 'fail', node });
  const tick: Action = { kind: 'tick' };
  /** Every action log of length ≤ 5 on each architecture (3 nodes are enough to reach each case). */
  function* logs(arch: Arch, depth = 5): Generator<Action[]> {
    const n = simulate(arch, []).at(-1)!.state.up.length;
    const acts: Action[] = [tick];
    for (let i = 0; i < n; i++) acts.push(fail(i), { kind: 'repair', node: i });
    const walk = function* (prefix: Action[]): Generator<Action[]> {
      yield prefix;
      if (prefix.length < depth) for (const a of acts) yield* walk([...prefix, a]);
    };
    yield* walk([]);
  }
  it('no heartbeat says "nothing needs to change" while service is lost', () => {
    for (const arch of ARCHS) {
      for (const p of PRESETS)
        for (const s of simulate(arch, p.actions))
          if (s.narration.key === 'step.tick') expect(s.state.served, arch).toBe(s.state.total);
      for (const log of logs(arch)) {
        const s = simulate(arch, log).at(-1)!;
        if (s.narration.key === 'step.tick') expect(s.state.served, arch).toBe(s.state.total);
        if (s.narration.key === 'step.detect') expect(s.state.up.some(Boolean)).toBe(true);
      }
    }
    expect(simulate('cs', [fail(0), tick]).at(-1)!.narration.key).toBe('step.tickDown.cs');
    const all = simulate('sym', [fail(0), fail(1), fail(2), tick]);
    expect(all.at(-2)!.narration.key).toBe('step.fail.symAll');
    expect(all.at(-1)!.narration.key).toBe('step.tickDown.symNone');
    expect(all.at(-1)!.marks).not.toContain('hb-detect');
  });
  it('a symmetric failure the survivors cannot absorb says so', () => {
    for (const id of ['two', 'standby']) {
      const t = simulate('sym', PRESETS.find((p) => p.id === id)!.actions);
      const fails = t.filter((s) => s.narration.key.startsWith('step.fail.sym'));
      expect(
        fails.map((s) => s.narration.key),
        id,
      ).toContain('step.fail.symFull');
    }
    expect(simulate('sym', [fail(0)]).at(-1)!.narration.key).toBe('step.fail.sym');
  });
});

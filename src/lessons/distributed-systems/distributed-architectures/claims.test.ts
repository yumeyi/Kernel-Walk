import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { ARCHS, simulate, TOTAL } from './engine';
import { PRESETS } from './presets';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('distributed-architectures: the Try this step matches the engine', () => {
  it('“first node fails”: step 4 is the first step after the asymmetric cluster’s failover', () => {
    quoted('distributed-systems/distributed-architectures/content.en.mdx', 'step 4');
    quoted('distributed-systems/distributed-architectures/content.zh-TW.mdx', '第 4 步');
    const actions = PRESETS.find((p) => p.id === 'one')!.actions;
    const asym = simulate('asym', actions).map((s) => s.state);
    // step 4 is trace[3]: the standby B has taken over and serves everyone again
    expect(asym[2]!.active).toBe(0);
    expect(asym[2]!.served).toBe(0);
    expect(asym[3]!.active).toBe(1);
    expect(asym[3]!.served).toBe(TOTAL.asym);
    // at step 4 the node is still down in every architecture, so the bar shows each one's resilience
    const step4 = ARCHS.map((a) => simulate(a, actions)[3]!.state);
    expect(step4.map((s) => s.up[0])).toEqual([false, false, false, false]);
    expect(step4.map((s) => `${s.arch} ${s.served}/${s.total}`)).toEqual([
      'cs 0/4',
      'p2p 5/5',
      'asym 4/4',
      'sym 6/6',
    ]);
  });

  it('Fix10 L-distributed-architectures-01: a symmetric cluster keeps full service after one failure, degrades after two', () => {
    expect(content_en).toContain('degraded once capacity runs out');
    expect(content_zh).toContain('容量不足時才降級');
    const run = (id: string) =>
      simulate('sym', PRESETS.find((p) => p.id === id)!.actions).map((s) => s.state);
    const one = run('one');
    expect(one.some((s) => s.up.filter(Boolean).length === 2 && s.served === TOTAL.sym)).toBe(true);
    const two = run('two');
    const afterTwo = two.filter((s) => s.up.filter(Boolean).length === 1);
    expect(afterTwo.length).toBeGreaterThan(0);
    expect(Math.max(...afterTwo.map((s) => s.served))).toBeLessThan(TOTAL.sym);
  });
});

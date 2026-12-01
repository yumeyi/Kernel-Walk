import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { strings } from './strings';
import conventionsEn from './conventions.en.mdx?raw';
import { HOST_MB, residentOf, simulate, summarize } from './engine';
import { PRESETS } from './presets';

describe('vm-memory lesson text', () => {
  it('Fix5: zh-TW says 配置實體記憶體 instead of the literal 支撐 for “backed”', () => {
    const zh = [contentZh, conventionsZh, JSON.stringify(strings['zh-TW'])].join('\n');
    expect(zh).not.toContain('支撐');
    expect(strings['zh-TW']['vm.detail']).toContain('已配置');
  });

  it('Fix6: double paging is the host swapping out a page the guest then swaps out too', () => {
    expect(contentEn).not.toContain('has already swapped out itself');
    expect(contentZh).not.toContain('客體自己已經交換出去');
    expect(quiz).not.toContain('already swapped');
    expect(contentEn).toContain('the host must first read it back from the host swap');
    expect(contentZh).toContain('主機得先從主機的交換空間把它讀回來');
  });
  it('Fix8: conventions say turning KSM off and on resets earlier un-sharing', () => {
    const t = simulate([
      { kind: 'start', vm: 0 },
      { kind: 'start', vm: 1 },
      { kind: 'ksm', on: true },
      { kind: 'cow', vm: 0 },
      { kind: 'ksm', on: false },
      { kind: 'ksm', on: true },
    ]);
    const afterCow = t.find((x) => x.narration.key.startsWith('step.cow'))!.state;
    expect(afterCow.vms[0]!.unshared).toBeGreaterThan(0);
    expect(t.at(-1)!.state.vms[0]!.unshared).toBe(0);
    expect(conventionsEn).toContain('Turning KSM off and on again starts over');
    expect(conventionsZh).toContain('把 KSM 關掉再打開會重新開始');
  });

  it('Fix10 L-vm-memory-01: Overcommit ends with 3072 MB used, under 40 % of the host', () => {
    const p = PRESETS.find((x) => x.id === 'overcommit')!;
    const last = summarize(simulate(p.actions).at(-1)!.state);
    expect(last.hostUsed).toBe(3072);
    expect(last.hostUsed / HOST_MB).toBeLessThan(0.4);
    expect(contentEn).toContain('the host uses only 3072 MB, under 40 % of its memory');
    expect(contentZh).toContain('主機也只用了 3072 MB，不到記憶體的四成');
  });

  it('Fix13 U13 Q3: ESXi uses its reclamation techniques roughly in that order (states vary by version)', () => {
    expect(contentEn).toContain('using them roughly in that order as pressure rises');
    expect(contentZh).toContain('隨著壓力上升大致依序使用它們');
  });

  it('Fix14 D11 (U13 doubt 2): the balloon takes never-touched memory first, as the conventions now say', () => {
    expect(conventionsEn).toContain(
      'Inflating the balloon is assumed to take never-touched guest memory first',
    );
    expect(conventionsZh).toContain('模擬假設 balloon 先拿走客體從未碰過的記憶體');
    // balloon preset: each VM touched 2560 MB, works with 512, then gives 1536 to the balloon;
    // backed drops only to 3072 − 1536 = 1536 (1024 reclaimed), not to the 1024 a free-page pick allows
    const p = PRESETS.find((x) => x.id === 'balloon')!;
    const t = simulate(p.actions);
    const end = t.at(-1)!.state;
    for (const v of end.vms) {
      expect(v.balloon).toBe(1536);
      expect(residentOf(v)).toBe(1536);
    }
  });
});

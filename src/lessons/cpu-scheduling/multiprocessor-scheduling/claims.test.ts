import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { metrics, MODES, simulate } from './engine';
import { PRESETS } from './presets';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('multiprocessor-scheduling: the conventions match the engine', () => {
  it('every process is ready at time 0, in every preset and mode', () => {
    quoted('cpu-scheduling/multiprocessor-scheduling/conventions.en.mdx', 'time 0');
    quoted('cpu-scheduling/multiprocessor-scheduling/conventions.zh-TW.mdx', '時間 0');
    for (const p of PRESETS)
      for (const mode of MODES) {
        const first = simulate({ ...p.input, mode })[0]!.state;
        expect(first.time).toBe(0);
        const present = [
          ...first.sharedQueue,
          ...first.coreQueues.flat(),
          ...first.coreRunning.filter((r) => r !== null),
        ].sort((a, b) => a - b);
        expect(present, `${p.id} ${mode}`).toEqual(first.procs.map((x) => x.index));
      }
  });

  it('big.LITTLE: aware placement halves the makespan but costs more energy (Fix10 M-multiprocessor-scheduling-01)', () => {
    expect(contentEn).toContain('take twice as long');
    expect(contentZh).toContain('完成時間會變成兩倍');
    const p = PRESETS.find((x) => x.id === 'big-little')!;
    const aware = metrics(simulate(p.input));
    const unaware = metrics(simulate({ ...p.input, hmpAware: false }));
    expect(unaware.makespan).toBe(2 * aware.makespan);
    expect(aware.energyUnits).toBeGreaterThan(unaware.energyUnits);
    expect(aware.energyUnits - unaware.energyUnits).toBeLessThan(unaware.energyUnits / 4);
  });

  it('Fix10 L-gap-08: EAS keeps light work on LITTLE; higher frequency costs more energy per unit of work', () => {
    expect(contentEn).toContain('Energy-Aware Scheduling (EAS) uses an energy model');
    expect(contentEn).toContain('dynamic power grows with frequency times voltage squared');
    expect(contentZh).toContain('能量感知排程（Energy-Aware Scheduling，EAS）依各類核心的能耗模型');
    expect(contentZh).toContain('動態功耗約與頻率乘以電壓平方成正比');
  });
});

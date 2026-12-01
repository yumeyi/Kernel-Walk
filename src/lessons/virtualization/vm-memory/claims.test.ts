import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { residentOf, simulate, summarize } from './engine';
import { PRESETS } from './presets';

describe('vm-memory: the Try this steps match the engine', () => {
  it('ballooning: the host swaps while every guest is idle, the last four steps (one balloon per guest) repair it, swapping stops after the second', () => {
    quoted('virtualization/vm-memory/content.en.mdx', 'four steps');
    quoted('virtualization/vm-memory/content.zh-TW.mdx', '後四步');
    quoted('virtualization/vm-memory/content.zh-TW.mdx', '前兩步');
    const p = PRESETS.find((x) => x.id === 'balloon')!;
    const trace = simulate(p.actions);
    expect(p.actions.slice(-4).map((a) => a.kind)).toEqual([
      'balloon',
      'balloon',
      'balloon',
      'balloon',
    ]);
    expect(p.actions.at(-5)!.kind).not.toBe('balloon');
    const before = trace.at(-5)!.state;
    // the working sets have shrunk back, yet the host still backs what the guests touched
    expect(before.vms.every((v) => v.running && v.demand < v.touched)).toBe(true);
    expect(summarize(before).hostSwap).toBeGreaterThan(0);
    // each step inflates one guest's balloon and takes 1024 MB of its backing away
    const backed = trace.slice(-5).map((t) => t.state.vms.map(residentOf));
    expect(backed.map((vms) => vms.filter((r) => r === 2560).length)).toEqual([4, 3, 2, 1, 0]);
    // the host stops swapping after the second of the four
    expect(trace.slice(-5).map((t) => summarize(t.state).hostSwap)).toEqual([2048, 1024, 0, 0, 0]);
  });
});

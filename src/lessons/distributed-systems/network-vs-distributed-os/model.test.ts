import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';

// Fix4 L-distributed-systems-10: the "Costs and limits" column of Computation migration only
// listed a benefit (saving bandwidth).
describe('network-vs-distributed-os explorer columns', () => {
  it('computation migration names its costs', () => {
    const c = ITEMS.find((i) => i.id === 'computation')!.c;
    expect(c.en).toMatch(/must spend its own CPU/);
    expect(c['zh-TW']).toMatch(/不划算/);
  });
});

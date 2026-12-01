import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';
import { strings } from './strings';

// Fix4 L-virtualization-06: run / layers sat under "What it separates or limits"; zones had history
// under Advantage and a classification under Limitation; strength's Limitation was a remedy.
describe('containers explorer columns', () => {
  it('overview boxes carry their own column titles, defined in both languages', () => {
    for (const id of ['run', 'layers', 'zones', 'strength']) {
      const labels = ITEMS.find((i) => i.id === id)!.labels;
      expect(labels, id).toBeDefined();
      for (const k of labels!) {
        expect(strings.en[k], `${id}:${k}`).toBeTruthy();
        expect(strings['zh-TW'][k], `${id}:${k}`).toBeTruthy();
      }
    }
  });
  it('the isolation-strength limitation names the limitation', () => {
    expect(ITEMS.find((i) => i.id === 'strength')!.c.en).toMatch(/^The shared kernel stays/);
  });
});

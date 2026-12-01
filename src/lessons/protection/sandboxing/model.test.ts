import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';
import { strings } from './strings';

// Fix4 M-protection-02 / L-protection-10: column titles and contents did not match (the layers
// "Mechanism" column held Docker examples, "Example" held cross-references; concept boxes sat under
// "What it allows" / "What it does").
describe('sandboxing explorer columns', () => {
  it('every own column title exists in both languages', () => {
    for (const i of ITEMS)
      for (const k of i.labels ?? []) {
        expect(strings.en[k], `${i.id}:${k}`).toBeTruthy();
        expect(strings['zh-TW'][k], `${i.id}:${k}`).toBeTruthy();
      }
  });

  it('concept boxes carry their own titles', () => {
    for (const id of ['split', 'sets', 'limits'])
      expect(ITEMS.find((i) => i.id === id)!.labels, id).toBeDefined();
  });

  it('no column is only a pointer to another lesson or group', () => {
    for (const i of ITEMS)
      for (const f of [i.a, i.b, i.c]) {
        expect(f.en, i.id).not.toMatch(/^(See |.* are covered in the .* lesson\.$)/);
        expect(f['zh-TW'], i.id).not.toMatch(/^(詳見|.*見「.*」那一課。$)/);
      }
  });
});

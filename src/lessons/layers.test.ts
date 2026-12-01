import { describe, expect, it } from 'vitest';
import { SCENARIO_IDS } from '@/system/scenarios';
import { CHAPTER_LAYERS, CHAPTER_SCENARIO, LAYERS } from './layers';
import { CHAPTERS } from './parts';

describe('chapter layers', () => {
  it('places every chapter (and only real chapters) in at least one layer', () => {
    expect(Object.keys(CHAPTER_LAYERS).sort()).toEqual(CHAPTERS.map((c) => c.id).sort());
    for (const layers of Object.values(CHAPTER_LAYERS)) {
      expect(layers.length).toBeGreaterThan(0);
      for (const l of layers) expect(LAYERS).toContain(l);
    }
  });

  it('maps every chapter to an existing System in Motion scenario', () => {
    expect(Object.keys(CHAPTER_SCENARIO).sort()).toEqual(CHAPTERS.map((c) => c.id).sort());
    for (const sc of Object.values(CHAPTER_SCENARIO)) {
      expect(SCENARIO_IDS).toContain(sc);
    }
  });
});

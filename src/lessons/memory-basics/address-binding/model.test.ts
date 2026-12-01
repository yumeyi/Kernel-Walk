import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import {
  ASSUMED_BASE,
  BOX_NAMES,
  BOXES,
  FACTS,
  LOAD_BASES,
  MODES,
  OFFSET,
  TEXT,
  bind,
} from './model';
import { PRESETS } from './presets';

describe('address binding model', () => {
  it('compile-time code is right only at the assumed base', () => {
    expect(bind('compile', ASSUMED_BASE).ok).toBe(true);
    const b = bind('compile', 2000);
    expect(b.ok).toBe(false);
    expect(b.physical).toBe(ASSUMED_BASE + OFFSET);
    expect(b.actual).toBe(2000 + OFFSET);
  });

  it('load-time and execution-time binding work at any base', () => {
    for (const base of LOAD_BASES)
      for (const m of ['load', 'exec'] as const) {
        const b = bind(m, base);
        expect(b.ok, `${m}@${base}`).toBe(true);
        expect(b.physical).toBe(base + OFFSET);
      }
  });

  it('only execution-time memory images keep the logical address', () => {
    expect(bind('exec', 2000).values.memory).toBe(`LOAD ${OFFSET}`);
    expect(bind('load', 2000).values.memory).toBe(`LOAD ${2000 + OFFSET}`);
  });

  it('has text for every mode and box in both locales, and valid presets', () => {
    for (const m of MODES) {
      for (const id of BOXES) {
        expect(TEXT[m][id].en.length).toBeGreaterThan(5);
        expect(TEXT[m][id]['zh-TW'].length).toBeGreaterThan(3);
      }
      expect(FACTS[m].movable.en).toBeTruthy();
    }
    for (const p of PRESETS) {
      expect(MODES).toContain(p.mode);
      expect(BOXES).toContain(p.select);
      expect(LOAD_BASES as readonly number[]).toContain(p.base);
    }
  });

  it('compile-time memory image and bus address show the assumed address at any base', () => {
    const b = bind('compile', 2000);
    expect(b.values.memory).toBe(`LOAD ${ASSUMED_BASE + OFFSET}`);
    expect(b.values.cpu).toBe(String(ASSUMED_BASE + OFFSET));
  });

  it('numbers written in the explanations match the constants', () => {
    const allowed = new Set([0, ASSUMED_BASE, OFFSET, ASSUMED_BASE + OFFSET].map(String));
    for (const m of MODES)
      for (const id of BOXES)
        for (const loc of ['en', 'zh-TW'] as const)
          for (const n of TEXT[m][id][loc].match(/\d+/g) ?? [])
            expect(allowed.has(n), `${m}/${id}: ${n}`).toBe(true);
  });
});

describe('address-binding lesson text (Fix6)', () => {
  it('the Try-this names the box by its on-screen label', () => {
    expect(contentEn).toContain(`the ${BOX_NAMES.cpu.en} box turns red`);
    expect(contentZh).toContain(`「${BOX_NAMES.cpu['zh-TW']}」方塊會變紅`);
  });
});

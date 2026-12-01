import { describe, expect, it } from 'vitest';
import { LAYERS } from './model';

describe('os-case-studies model', () => {
  it('Fix6: the HAL hides chipsets, not instruction sets, and is a stub on x64 since 2004', () => {
    const hal = LAYERS.find((l) => l.id === 'win-hal')!;
    expect(hal.note.en).not.toMatch(/It is why Windows has historically run on/);
    expect(hal.note.en).toContain('same processor architecture');
    expect(hal.example.en).toContain('Windows 10 version 2004');
    expect(hal.example['zh-TW']).toContain('Windows 10 2004 版');
  });
});

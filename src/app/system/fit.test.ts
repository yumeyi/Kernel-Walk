import { describe, expect, it } from 'vitest';
import { fitFont } from './fit';

describe('fitFont', () => {
  it('keeps the base size when the text fits and shrinks it otherwise', () => {
    expect(fitFont('CPU 0', 180, 16)).toBe(16);
    expect(fitFont('Page-fault handler', 116, 16)).toBeLessThan(16);
    expect(fitFont('又只剩 bash 使用', 90, 14)).toBeLessThan(14);
  });

  it('counts CJK characters as full width and never goes below the minimum', () => {
    expect(fitFont('分頁錯誤處理', 116, 16)).toBe(16);
    expect(fitFont('分'.repeat(40), 50, 16)).toBe(10);
    expect(fitFont('', 50, 16)).toBe(16);
  });
});

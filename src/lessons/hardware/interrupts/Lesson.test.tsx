import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import { SCENARIOS } from './engine';
import Lesson from './Lesson';

afterEach(cleanup);

const CJK = /\p{Script=Han}|[（）]/u;

/** Text with Chinese whose nearest font utility is `font-mono` (as in monoCjk.test.tsx). */
function monoCjk(root: HTMLElement): string[] {
  const bad: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!CJK.test(n.textContent ?? '') || n.parentElement?.closest('title, .sr-only, pre'))
      continue;
    if (n.parentElement?.closest('.font-mono, .font-sans')?.classList.contains('font-mono'))
      bad.push(n.textContent!.trim());
  }
  return bad;
}

describe('interrupts stage text (zh-TW)', () => {
  it('keeps translated words of the saved-state frames out of font-mono at every step', () => {
    for (const sc of SCENARIOS) {
      const { container } = renderLesson(Lesson, { locale: 'zh-TW', search: `?scenario=${sc}` });
      expect(stepCount(container)).toBeGreaterThan(1);
      for (let i = 0; i < stepCount(container); i++) {
        stepTo(container, i);
        expect(monoCjk(container), `${sc} step ${i}`).toEqual([]);
      }
      cleanup();
    }
  });

  it('writes the terminated note with full-width brackets', () => {
    const { container } = renderLesson(Lesson, { locale: 'zh-TW', search: '?scenario=exception' });
    stepTo(container, stepCount(container) - 1);
    expect(container.textContent).not.toMatch(/\(行程已終止\)/);
  });
});

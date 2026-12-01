import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

// L-deadlocks-11: the per-tick narration joined zh sentences with a space after 。
describe('livelock tick narration', () => {
  const firstTick = (locale: 'en' | 'zh-TW') => {
    const { container } = renderLesson(Lesson, { locale, search: '?preset=random' });
    const scrub = container.querySelector<HTMLInputElement>('input[type="range"]')!;
    act(() => {
      fireEvent.change(scrub, { target: { value: '1' } });
    });
    return container.textContent ?? '';
  };

  it('zh-TW: no space after 。 between the two threads’ events', () => {
    const text = firstTick('zh-TW');
    expect(text).toMatch(/T1 取得它的第一把鎖。T2/);
    expect(text).not.toMatch(/。 T2/);
  });

  it('en: sentences stay separated by a space', () => {
    expect(firstTick('en')).toMatch(/\. T2/);
  });
});

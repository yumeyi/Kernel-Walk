import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { choose, renderLesson } from '../../_testRender';
import { strings } from './strings';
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

// Fix16 M-U12-01: back-off and seed were plain useState; a reload or a shared link lost them.
describe('livelock settings in the URL', () => {
  const group = strings.en['mode.label'];
  const lit = () =>
    screen
      .queryAllByRole('button', { pressed: true, hidden: true })
      .map((b) => b.textContent ?? '');
  it('a back-off that is a preset becomes that preset', () => {
    const { router } = renderLesson(Lesson);
    choose(document.body, group, strings.en['mode.asymmetric']);
    expect(router.state.location.search).toBe('?preset=asymmetric');
    expect(lit()).toContain('T2 always waits one tick longer: no randomness needed');
    choose(document.body, group, strings.en['mode.fixed']);
    expect(router.state.location.search).toBe('');
  });
  it('a random seed that is no preset survives a reload', () => {
    const first = renderLesson(Lesson, { search: '?preset=random' });
    const box = screen.getByLabelText(strings.en['seed.label']);
    act(() => {
      fireEvent.change(box, { target: { value: '7' } });
      fireEvent.keyDown(box, { key: 'Enter' });
      fireEvent.blur(box);
    });
    const search = first.router.state.location.search;
    expect(search).toBe('?mode=random&seed=7');
    first.unmount();
    renderLesson(Lesson, { search });
    expect(screen.getByLabelText(strings.en['seed.label'])).toHaveValue('7');
    expect(lit()).toContain(strings.en['mode.random']);
  });
  it.each(['?seed=-3', '?seed=2.6', '?mode=random&seed=99999999'])('drops %s', async (search) => {
    const { router } = renderLesson(Lesson, { search });
    await act(async () => {});
    expect(router.state.location.search).not.toContain('seed=');
  });
});

import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { LESSONS, lessonPath } from '@/lessons/registry';
import { routes } from './router';

function mountAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}
const press = (key: string, target: Element | Window = window, init: KeyboardEventInit = {}) =>
  act(() => {
    fireEvent.keyDown(target, { key, ...init });
  });

// jsdom has no scrolling; a page change scrolls to the top
beforeAll(() => {
  window.scrollTo = () => {};
});
afterEach(cleanup);

describe('P / N go to the previous / next lesson', () => {
  const [first, second, third] = LESSONS;

  it('N and P move along the lesson order, in the current language', async () => {
    const router = mountAt(lessonPath('zh-TW', second!));
    press('n');
    await waitFor(() => expect(router.state.location.pathname).toBe(lessonPath('zh-TW', third!)));
    press('P');
    await waitFor(() => expect(router.state.location.pathname).toBe(lessonPath('zh-TW', second!)));
    press('p');
    await waitFor(() => expect(router.state.location.pathname).toBe(lessonPath('zh-TW', first!)));
  });

  it('P on the first lesson stays put', async () => {
    const router = mountAt(lessonPath('en', first!));
    press('p');
    await new Promise((r) => setTimeout(r, 20));
    expect(router.state.location.pathname).toBe(lessonPath('en', first!));
  });

  it('is ignored while typing, with modifiers, during IME composition and on key repeat', async () => {
    const router = mountAt(lessonPath('en', second!));
    const input = document.createElement('input');
    document.body.appendChild(input);
    press('n', input);
    press('n', window, { ctrlKey: true });
    press('n', window, { metaKey: true });
    press('n', window, { altKey: true });
    press('n', window, { isComposing: true });
    press('n', window, { repeat: true });
    await new Promise((r) => setTimeout(r, 20));
    expect(router.state.location.pathname).toBe(lessonPath('en', second!));
    input.remove();
  });
});

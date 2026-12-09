import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

const settle = () => act(() => new Promise((r) => setTimeout(r, 20)));

describe('message-passing settings picked by hand survive a reload (Fix16 M-U04-01)', () => {
  it('bounded → capacity 0 (the default) stays 0 after a reload', async () => {
    const { router } = renderLesson(Lesson, { search: '?preset=bounded' });
    await settle();
    const zero = () =>
      within(screen.getByRole('group', { name: 'Capacity' })).getByRole('button', {
        name: '0 (no buffer)',
      });
    act(() => {
      fireEvent.click(zero());
    });
    await settle();
    const url = router.state.location.search;
    expect(url).toContain('cap=0');
    cleanup();
    renderLesson(Lesson, { search: url });
    await settle();
    expect(zero()).toHaveAttribute('aria-pressed', 'true');
  });

  it('nonblocking → blocking send (the default) stays checked after a reload', async () => {
    const { router } = renderLesson(Lesson, { search: '?preset=nonblocking' });
    await settle();
    const box = () => screen.getByRole('checkbox', { name: 'Blocking send' });
    expect(box()).not.toBeChecked();
    act(() => {
      fireEvent.click(box());
    });
    await settle();
    const url = router.state.location.search;
    expect(url).toContain('bs=yes');
    cleanup();
    renderLesson(Lesson, { search: url });
    await settle();
    expect(box()).toBeChecked();
  });
});

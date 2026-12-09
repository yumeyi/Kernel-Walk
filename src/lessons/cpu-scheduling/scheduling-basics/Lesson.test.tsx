import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('scheduling-basics choices in the URL (Fix16 M-U08-01)', () => {
  it('non-preemptive, transition 4 and a metric survive a reload', () => {
    const a = renderLesson(Lesson, { search: '?view=decisions' });
    act(() => {
      fireEvent.click(
        within(screen.getByRole('group', { name: 'Scheduler type' })).getByRole('button', {
          name: /Non-preemptive/,
        }),
      );
    });
    const box = [...document.querySelectorAll('[data-hotspot="exit"]')][0]!;
    act(() => {
      fireEvent.click(box);
    });
    const url = a.router.state.location.search;
    expect(url).toContain('pre=n');
    expect(url).toContain('dec=exit');
    cleanup();
    renderLesson(Lesson, { search: url });
    expect(document.querySelector('[data-hotspot="exit"]')).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(screen.getByRole('group', { name: 'Scheduler type' })).getByRole('button', {
        name: /Non-preemptive/,
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('the metric view keeps its metric', () => {
    renderLesson(Lesson, { search: '?view=metrics&metric=dispatch' });
    expect(screen.getByRole('button', { name: 'Dispatch latency' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

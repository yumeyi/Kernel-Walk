import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

describe('thread-scheduling view', () => {
  it('deselecting the region clears the code highlight', () => {
    const { container } = renderLesson(Lesson);
    const lit = () => container.querySelectorAll('[aria-current="step"]').length;
    expect(lit()).toBeGreaterThan(0);
    const region = screen.getByRole('button', { name: 'User thread scheduler (PCS)' });
    act(() => {
      fireEvent.click(region);
    });
    expect(lit()).toBe(0);
  });

  it('Fix16 M-U08-01: a question with 1 LWP keeps its count after a reload', () => {
    const tab = () =>
      act(() => {
        fireEvent.click(screen.getByRole('tab', { name: 'Questions' }));
      });
    const a = renderLesson(Lesson);
    tab();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /from 1 LWP to 2 LWPs/ }));
    });
    const url = a.router.state.location.search;
    expect(url).toContain('lwp=1');
    const before = a.container.textContent;
    a.unmount();
    const b = renderLesson(Lesson, { search: url });
    tab();
    expect(b.container.textContent).toBe(before);
    expect(screen.getByRole('button', { name: /from 1 LWP to 2 LWPs/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('states the assumptions behind the CPU-share estimate (S-cpu-scheduling-12)', () => {
    const { container } = renderLesson(Lesson);
    expect(container.textContent).toContain(
      'Assumes 2 CPUs, every thread always runnable, and equal weights.',
    );
  });
});

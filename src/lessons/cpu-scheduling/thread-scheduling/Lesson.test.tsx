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

  it('states the assumptions behind the CPU-share estimate (S-cpu-scheduling-12)', () => {
    const { container } = renderLesson(Lesson);
    expect(container.textContent).toContain(
      'Assumes 2 CPUs, every thread always runnable, and equal weights.',
    );
  });
});

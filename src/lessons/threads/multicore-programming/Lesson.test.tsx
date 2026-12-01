import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

describe('multicore-programming view', () => {
  it('substitutes the serial fraction as typed, so the formula reproduces the speedup', () => {
    const { container } = renderLesson(Lesson);
    const box = screen.getByLabelText('Serial fraction (must run on one core)', {
      selector: 'input[inputmode="decimal"]',
    });
    act(() => {
      fireEvent.change(box, { target: { value: '12.34' } });
      fireEvent.blur(box);
    });
    const text = container.textContent ?? '';
    // Three decimals showed "0.123 + 0.877", which gives a different speedup.
    expect(text).toContain('1 / (0.1234 + 0.8766 /');
    expect(text).toContain('(S = 12.34%)');
  });

  it('shows the Gustafson scaled speedup as a metric (S-threads-02)', () => {
    const { container } = renderLesson(Lesson);
    const cards = [...container.querySelectorAll('dt')].map((d) => d.textContent);
    expect(cards).toContain('Scaled speedup (Gustafson)');
  });
});

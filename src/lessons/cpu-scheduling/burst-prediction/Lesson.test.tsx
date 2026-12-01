import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

describe('burst-prediction view', () => {
  it('substitutes α with the digits typed, so the terms add up to the result', () => {
    const { container } = renderLesson(Lesson);
    const box = screen.getByLabelText('Smoothing weight (α)', {
      selector: 'input[inputmode="decimal"]',
    });
    act(() => {
      fireEvent.change(box, { target: { value: '0.333' } });
      fireEvent.blur(box);
    });
    const text = container.textContent ?? '';
    // Two decimals showed "0.33 × … + 0.67 × …" and "2.66 + 4", which does not sum to 6.67.
    expect(text).toMatch(/0\.333 × \d+ \+ 0\.667 ×/);
    expect(text).not.toMatch(/0\.33 × \d+ \+ 0\.67 ×/);
  });
});

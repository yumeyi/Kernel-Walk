import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

describe('quantum-tradeoff view', () => {
  it('substitutes the context-switch cost as typed, so the formula gives the shown utilisation', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=cs-overhead' });
    const box = screen.getByLabelText('Context-switch time', {
      selector: 'input[inputmode="decimal"]',
    });
    act(() => {
      fireEvent.change(box, { target: { value: '0.25' } });
      fireEvent.blur(box);
    });
    const text = container.textContent ?? '';
    // 30 / (30 + 29 × 0.25) = 80.5 % (the cost used to be shown rounded to 0.3).
    expect(text).toContain('30 / (30 + 29 × 0.25)');
    expect(text).toContain('80.5%');
  });
});

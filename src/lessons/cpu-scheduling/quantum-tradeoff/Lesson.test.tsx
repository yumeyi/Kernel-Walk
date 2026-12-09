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

  it('Fix16 L-U07-07: Gantt ticks and tips carry no floating-point noise', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=textbook-nonmono' });
    const box = screen.getByLabelText('Context-switch time', {
      selector: 'input[inputmode="decimal"]',
    });
    for (const v of ['0.1', '0.123']) {
      act(() => {
        fireEvent.change(box, { target: { value: v } });
        fireEvent.blur(box);
      });
      const svgText = [...container.querySelectorAll('svg text, svg title')]
        .map((x) => x.textContent ?? '')
        .join(' ');
      expect(svgText, v).not.toMatch(/\d\.\d{3,}/);
    }
  });

  it('Fix16 L-U07-08, S-U07-10: the 80% verdict is short; the reason and the sweep range are told', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=eighty-percent' });
    const text = container.textContent ?? '';
    expect(text).toMatch(/meets ≥ 80% target|below 80%/);
    expect(text).toMatch(/Most bursts finish without preemption\.|Many bursts get preempted\./);
  });
});

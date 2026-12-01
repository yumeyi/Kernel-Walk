import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

const type = (label: string, v: string) => {
  const box = screen.getByRole('textbox', { name: label });
  act(() => {
    fireEvent.change(box, { target: { value: v } });
    fireEvent.blur(box);
  });
  return box;
};

describe('os-services policy calculator', () => {
  it('substitutes the exact inputs into the formulas (no rounding of q) and keeps µs whole', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Mechanism vs. policy' }));
    });
    type('Time slice q', '0.104');
    expect(document.body.textContent).toContain('0.005 ÷ (0.104 + 0.005) = 4.59%');
    expect(document.body.textContent).toContain('3 × 0.104 + 4 × 0.005 = 0.332 ms');
    expect(type('Context-switch cost', '1.4')).toHaveValue('1');
  });
  it('a policy preset sets q, n and s, and stays lit only while all three match', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Mechanism vs. policy' }));
    });
    const balanced = () => screen.getByRole('button', { name: 'Balanced (q = 20 ms)' });
    expect(balanced()).toHaveAttribute('aria-pressed', 'true');
    type('Runnable CPU-bound tasks', '10');
    expect(balanced()).toHaveAttribute('aria-pressed', 'false');
    type('Context-switch cost', '100');
    act(() => {
      fireEvent.click(balanced());
    });
    expect(screen.getByRole('textbox', { name: 'Time slice q' })).toHaveValue('20');
    expect(screen.getByRole('textbox', { name: 'Runnable CPU-bound tasks' })).toHaveValue('4');
    expect(screen.getByRole('textbox', { name: 'Context-switch cost' })).toHaveValue('5');
    expect(balanced()).toHaveAttribute('aria-pressed', 'true');
    expect(document.body.textContent).toContain('3 × 20 + 4 × 0.005 = 60.02 ms');
  });
});

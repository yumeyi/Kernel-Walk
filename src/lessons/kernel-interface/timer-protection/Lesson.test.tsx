import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('timer-protection inputs', () => {
  it('a fractional time slice is rounded in the text box too', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const box = screen.getByRole('textbox', { name: strings.en['in.quantum'] });
    act(() => {
      fireEvent.change(box, { target: { value: '2.3' } });
      fireEvent.blur(box);
    });
    expect(box).toHaveValue('2');
  });
});

describe('timer-protection display (Fix16)', () => {
  it('L-U02-02: the code panel follows the quantum', () => {
    renderLesson(Lesson, { search: '?mode=timer&q=5' });
    expect(document.body.textContent).toContain('#define QUANTUM_TICKS 5');
    expect(document.body.textContent).not.toContain('#define QUANTUM_TICKS 2');
  });
  it.each([1, 2, 4])('L-U02-03: hack q=%i ends with the timer shown as stopped', (q) => {
    const { container } = renderLesson(Lesson, { search: `?mode=hack&q=${q}` });
    stepTo(container, stepCount(container) - 1);
    expect(screen.getByText(strings.en['stat.counterIdle'])).toBeInTheDocument();
    expect(screen.getByText(strings.en['stat.counterIdleWhy'])).toBeInTheDocument();
  });
});

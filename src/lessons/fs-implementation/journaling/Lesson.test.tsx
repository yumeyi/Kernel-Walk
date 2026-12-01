import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('journaling crash input', () => {
  it('"no crash" stays "no crash" after switching to the journal (Fix4 L-fs-implementation-32)', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=none-garbage' });
    const box = screen.getByRole('textbox', { name: strings.en['in.crash'] });
    act(() => {
      fireEvent.change(box, { target: { value: '3' } });
      fireEvent.blur(box);
    });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: strings.en['mode.journal'] }));
    });
    stepTo(container, stepCount(container) - 1);
    expect(document.body.textContent).toContain(strings.en['end.complete']);
    expect(screen.getByRole('textbox', { name: strings.en['in.crash'] })).toHaveValue('9');
  });
});

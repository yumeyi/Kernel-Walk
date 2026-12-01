import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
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

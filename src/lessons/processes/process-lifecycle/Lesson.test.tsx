import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

describe('process-lifecycle view', () => {
  it('a fractional loop count is rounded and only a valid n goes into the URL', () => {
    const { router } = renderLesson(Lesson);
    const box = screen.getByLabelText('Loop count n', { selector: 'input[inputmode="decimal"]' });
    act(() => {
      fireEvent.change(box, { target: { value: '3.7' } });
      fireEvent.blur(box);
    });
    expect((box as HTMLInputElement).value).toBe('4');
    expect(router.state.location.search).toContain('n=4');
    expect(router.state.location.search).not.toContain('3.7');
  });
});

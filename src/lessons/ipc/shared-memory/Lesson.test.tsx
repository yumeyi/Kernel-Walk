import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('shared-memory buffer size', () => {
  it('a fractional size is rounded in the box, the state and the URL', () => {
    const { router } = renderLesson(Lesson);
    const box = screen.getByRole('textbox', { name: strings.en['size.label'] });
    act(() => {
      fireEvent.change(box, { target: { value: '6.4' } });
      fireEvent.blur(box);
    });
    expect(box).toHaveValue('6');
    expect(router.state.location.search).toContain('size=6');
  });

  it('the program’s #define B follows the buffer size (S-ipc-15)', () => {
    const { container } = renderLesson(Lesson, { search: '?size=8' });
    expect(container.textContent).toContain('#define B 8');
    expect(container.textContent).not.toContain('#define B 5');
  });
});

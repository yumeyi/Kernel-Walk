import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

// Fix16 L-U11-03: the unsafe version's writer never waits, yet the Verifier reported "0" readers
// overtaking it; the stage already hid that count.
describe('readers-writers verifier', () => {
  const open = (search: string) => {
    const r = renderLesson(Lesson, { search });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: strings.en['panel.verify'] }));
    });
    return r;
  };
  it('has no overtake count for the unsafe version', () => {
    const { container } = open('?preset=unsafe');
    expect(container.textContent).toContain(strings.en['verify.deadlock']);
    expect(container.textContent).not.toContain(strings.en['verify.overtakes']);
  });
  it('keeps it where the writer can wait', () => {
    const { container } = open('?preset=first-starve');
    expect(container.textContent).toContain(strings.en['verify.overtakes']);
  });
});

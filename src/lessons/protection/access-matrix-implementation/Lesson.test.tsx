import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

// Fix4 L-protection-11: the chosen question lived in React state only, so a reload or a shared
// link lost the second and third guided questions.
describe('access-matrix-implementation question', () => {
  it('reads the question from the URL and writes it back', () => {
    renderLesson(Lesson, { search: '?impl=caps&q=what' });
    expect(screen.getByRole('button', { name: strings.en['q.what'] })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    cleanup();
    const { router } = renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: strings.en['q.revoke'] }));
    });
    expect(router.state.location.search).toContain('q=revoke');
  });
});

import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('atomic-instructions ticket lock', () => {
  it('a thread back at the start of a round shows no stale ticket number', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=ticket' });
    for (let i = 0; i < stepCount(container); i++) {
      stepTo(container, i);
      for (const card of screen
        .getAllByRole('region')
        .filter((r) => /^T\d$/.test(r.getAttribute('aria-label') ?? ''))) {
        const next = card.querySelector('li[aria-current="step"]');
        const first = card.querySelector('li');
        if (next && next === first)
          expect(card.textContent, `step ${i}`).not.toMatch(/of \d · my = /);
      }
    }
  });
});

import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

const cards = () =>
  screen.getAllByRole('region').filter((r) => /^T\d$/.test(r.getAttribute('aria-label') ?? ''));

describe('barrier thread cards', () => {
  // Fix16 S-U11-V-02: back at compute() in round 2 the card still showed last round's `my`.
  it('shows `my` only once `int my = gen;` has run this round', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=correct' });
    stepTo(container, stepCount(container) - 1);
    let checked = 0;
    for (const card of cards()) {
      const items = [...card.querySelectorAll('li')];
      const at = items.findIndex((li) => li.getAttribute('aria-current') === 'step');
      if (at >= 0 && at <= 2) {
        checked++;
        expect(card.textContent).not.toMatch(/my = \d/);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  // Fix16 M-U11-05: lines a jump skipped are not struck through.
  it('strikes through nothing at or after the current line', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=correct' });
    for (let i = 0; i < stepCount(container); i++) {
      stepTo(container, i);
      for (const card of cards()) {
        const items = [...card.querySelectorAll('li')];
        const at = items.findIndex((li) => li.getAttribute('aria-current') === 'step');
        const struck = items.map((li) => li.className.includes('line-through'));
        if (at >= 0) expect(struck.slice(at).some(Boolean), `step ${i}`).toBe(false);
      }
    }
  });
});

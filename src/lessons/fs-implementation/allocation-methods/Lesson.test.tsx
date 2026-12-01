import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

const filesColumn = () => {
  const table = [...document.querySelectorAll('table')].find(
    (x) => x.querySelector('thead th')?.textContent === strings.en['cmp.method'],
  )!;
  return [...table.querySelectorAll('tbody tr')].map((r) => r.lastElementChild?.textContent);
};

describe('allocation-methods compare tab', () => {
  it('compares the methods at the current step, not after the whole log (Fix4 L-fs-implementation-07)', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=random-read' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: strings.en['panel.compare'] }));
    });
    stepTo(container, 0);
    expect(filesColumn()).toEqual(['—', '—', '—', '—', '—']);
    stepTo(container, stepCount(container) - 1);
    expect(filesColumn()).toEqual(['A', 'A', 'A', 'A', 'A']);
  });
});

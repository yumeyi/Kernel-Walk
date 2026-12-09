import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

// Fix16 L-U10-05: the starvation scenario has no lock, but the legend listed "blocked on the lock".
describe('liveness timeline legend', () => {
  const blocked = strings.en['tl.blocked'];
  it.each(['starvation', 'aging'])('%s lists no blocked state', (preset) => {
    const { container } = renderLesson(Lesson, { search: `?preset=${preset}` });
    expect(container.textContent).not.toContain(blocked);
  });
  it('inversion keeps it', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=inversion' });
    expect(container.textContent).toContain(blocked);
  });
});

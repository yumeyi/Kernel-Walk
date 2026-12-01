import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('monitors swimlane', () => {
  it('a Hoare signaler waiting in the urgent queue is marked as waiting, not as a plain step', () => {
    renderLesson(Lesson, { search: '?preset=hoare' });
    const cells = screen.getAllByRole('button').filter((b) => b.textContent === 'urg');
    expect(cells.length).toBeGreaterThan(0);
    for (const c of cells) expect(c.className).toContain('ring-warn');
  });
});

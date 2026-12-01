import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('deadlock-detection timeline markers', () => {
  it('aborting every deadlocked process ends on a green “recovered” marker', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=abort-all' });
    const last = [...container.querySelectorAll('[title]')].filter((e) =>
      /^absolute top-0/.test(e.getAttribute('class') ?? ''),
    );
    expect(last.at(-1)?.getAttribute('title')).toBe(strings.en['verdict.recovered']);
    expect(last.at(-1)?.getAttribute('class')).toContain('bg-ok');
  });

  // L-deadlocks-09: the abort marker's tooltip was the whole narration sentence
  it('labels the abort-one marker with the victim only', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=abort-one' });
    const titles = [...container.querySelectorAll('[title]')].map((e) => e.getAttribute('title'));
    expect(titles).toContain('Abort P0');
  });
});

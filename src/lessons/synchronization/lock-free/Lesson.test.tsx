import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('lock-free stage', () => {
  // Fix16 L-U10-06: the zh chain label ended in a full-width colon and JSX added a space after it.
  it('writes the chain label with the locale’s colon', () => {
    const zh = renderLesson(Lesson, { locale: 'zh-TW', search: '?preset=aba' });
    expect(zh.container.textContent).toContain('從 head 看到的 stack：');
    expect(zh.container.textContent).not.toMatch(/stack： /);
    zh.unmount();
    const en = renderLesson(Lesson, { search: '?preset=aba' });
    expect(en.container.textContent).toContain('The stack as seen from head: ');
  });

  // Fix16 L-U10-V-01: the Player lets Space/Home/End through only to a scrollable `region`.
  it('each thread listing is a labelled scroll region', () => {
    renderLesson(Lesson, { search: '?preset=aba' });
    for (const name of ['Code of T1', 'Code of T2']) {
      const list = screen.getByRole('region', { name });
      expect(list).toHaveAttribute('tabindex', '0');
      // The region wraps the list; the <ol> keeps its list role (axe: listitem).
      expect(list.querySelector(':scope > ol')).not.toBeNull();
    }
  });
});

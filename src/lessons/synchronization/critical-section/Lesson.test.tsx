import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import { strings as smeStrings } from '../software-mutual-exclusion/strings';
import Lesson from './Lesson';
import { ATTEMPT_IDS, ATTEMPTS } from './model';
import { PRESETS } from './presets';

afterEach(cleanup);

const pressed = (name: string) =>
  screen.getAllByRole('button', { name, hidden: true }).some((b) => b.ariaPressed === 'true');

// L-U09-01: the requirement / attempt and the interrupt case were useState, so a reload or a shared
// link lost the choice a guided question had made.
describe('critical-section keeps every view’s choice in the URL', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))(
    'guided question %s survives a reload',
    (_, p) => {
      const first = renderLesson(Lesson);
      const q = screen.getByRole('button', { name: p.question.en, hidden: true });
      act(() => {
        fireEvent.click(q);
      });
      const search = first.router.state.location.search;
      if (p.view !== 'structure') expect(search).toContain(`view=${p.view}`);
      first.unmount();

      const again = renderLesson(Lesson, { search });
      const on = [...again.container.querySelectorAll('[aria-pressed="true"]')].map(
        (b) => b.getAttribute('data-hotspot') ?? b.textContent,
      );
      // The view tab plus the item the question selects.
      expect(on.length).toBe(2);
      expect(on.join(' ')).not.toBe('');
      expect(again.router.state.location.search).toBe(search);
    },
  );

  it('a deselected requirement stays deselected after a reload', () => {
    const first = renderLesson(Lesson, { search: '?view=requirements' });
    expect(pressed('Mutual exclusion')).toBe(true);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Mutual exclusion', hidden: true }));
    });
    const search = first.router.state.location.search;
    first.unmount();
    renderLesson(Lesson, { search });
    expect(pressed('Mutual exclusion')).toBe(false);
  });
});

// L-U09-02: the attempt was called “Raise flag, then wait” here and “Flag, then wait” on the
// Software Solutions page that the table's footnote points to.
describe('attempt names match the Software Solutions lesson', () => {
  it.each(ATTEMPT_IDS)('%s', (id) => {
    const sme = smeStrings.en[`algo.${id}` as keyof typeof smeStrings.en];
    expect(ATTEMPTS[id].name.en).toBe(sme);
    const smeZh = smeStrings['zh-TW'][`algo.${id}` as keyof (typeof smeStrings)['zh-TW']];
    expect(ATTEMPTS[id].name['zh-TW']).toBe(smeZh);
  });
});

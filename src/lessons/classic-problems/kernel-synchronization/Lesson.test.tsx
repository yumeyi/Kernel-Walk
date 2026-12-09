import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PARTS } from './model';
import { PRESETS } from './presets';
import { strings } from './strings';

afterEach(cleanup);

const pressedBoxes = () => document.querySelectorAll('[data-hotspot][aria-pressed="true"]');

describe('kernel-synchronization selection', () => {
  // Fix16 L-U11-08: a ?sel= of another mechanism dimmed every box with none selected.
  it('a stage of another mechanism selects nothing and leaves the URL', async () => {
    const { router, container } = renderLesson(Lesson, { search: '?mech=futex&sel=sl-disable' });
    expect(container.querySelectorAll('[data-hotspot].opacity-50')).toHaveLength(0);
    await waitFor(() => expect(router.state.location.search).toBe('?mech=futex'));
  });

  // The tour switches mechanism and selection in one click: the new ?sel= must not be dropped as
  // a stage of the old mechanism.
  it.each(PRESETS.map((p) => [p.id, p] as const))(
    'guided question %s selects its stage',
    async (_, p) => {
      const { router } = renderLesson(Lesson, { search: '?mech=windows' });
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: p.question.en, hidden: true }));
      });
      await waitFor(() => expect(router.state.location.search).toContain(`sel=${p.select}`));
      expect(PARTS[p.mech].some((x) => x.id === p.select)).toBe(true);
      expect(pressedBoxes()).toHaveLength(1);
    },
  );

  // Fix16 S-U11-09: the lost-wakeup question pointed at the hash-bucket stage; the value check that
  // answers it is explained under FUTEX_WAIT.
  it('the lost-wakeup question opens the stage whose pitfall answers it', () => {
    const p = PRESETS.find((x) => x.id === 'lost')!;
    const part = PARTS[p.mech].find((x) => x.id === p.select)!;
    expect(part.pitfall.en).toContain('lost-wakeup');
    expect(part.pitfall.en).toContain('EAGAIN');
  });
});

// Fix16 L-U11-07: the one-row layout came on at a 1024 px viewport, where the stage beside the side
// panel is only ~530 px wide and the 10.5-unit text fell below 10 px.
describe('kernel-synchronization diagram layout', () => {
  it('uses two columns while its box is narrower than the one-row layout needs', () => {
    const { container } = renderLesson(Lesson);
    // jsdom has no layout: the box measures 0 px wide
    const svg = container.querySelector(
      `svg[aria-label^="${strings.en['diagram.label'].split('{')[0]}"]`,
    );
    expect(svg?.getAttribute('viewBox')).toMatch(/^0 0 340 /);
  });
});

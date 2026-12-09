import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { renderLesson } from '../../_testRender';
import { LockGraph } from './Diagram';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('deadlock-prevention lock order', () => {
  // L-deadlocks-05: with the order applied the note still described the wrong order as current
  it('marks the case note as the original code once the global order is applied', () => {
    renderLesson(Lesson, { search: '?view=order' });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Opposite order/ }));
    });
    expect(screen.queryByText(strings.en['order.appliedNote'])).toBeNull();
    act(() => {
      fireEvent.click(screen.getByRole('checkbox', { name: strings.en['order.apply'] }));
    });
    expect(screen.getByText(strings.en['order.appliedNote'])).toBeInTheDocument();
    expect(screen.getByText(/^Original code: /)).toBeInTheDocument();
  });

  // L-deadlocks-04: two threads with the same lock order drew on one curve and their labels overlapped
  // Fix16 L-U12-03: the two labels still overlapped (10 units apart); one label names both threads
  it('draws same-direction edges of different threads on different curves', () => {
    const { container } = render(
      <I18nProvider locale="en">
        <LockGraph
          edges={[
            { from: 'a', to: 'b', thread: 0 },
            { from: 'a', to: 'b', thread: 1 },
            { from: 'b', to: 'c', thread: 0 },
          ]}
          cycle={null}
          t={(k) => k}
        />
      </I18nProvider>,
    );
    const paths = [...container.querySelectorAll('path[fill="none"]')].map((p) =>
      p.getAttribute('d'),
    );
    expect(paths).toHaveLength(3);
    expect(paths[0]).not.toBe(paths[1]);
    const labels = [...container.querySelectorAll('text')]
      .map((x) => x.textContent ?? '')
      .filter((x) => /^T\d/.test(x));
    expect(labels).toEqual(['T1, T2', 'T1']);
  });

  // S-deadlocks-13: the selections were React state only, so a guided question could not be linked
  it('keeps the condition, case and order in the URL', () => {
    const { router } = renderLesson(Lesson, { search: '?view=order&case=ring&ordered=on' });
    expect(screen.getByRole('button', { name: 'Three-lock ring', pressed: true })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: strings.en['order.apply'] })).toBeChecked();
    act(() => {
      fireEvent.click(screen.getByRole('checkbox', { name: strings.en['order.apply'] }));
    });
    expect(router.state.location.search).not.toContain('ordered');
    cleanup();
    renderLesson(Lesson, { search: '?cond=holdWait' });
    const pressed = within(
      screen.getByRole('group', { name: strings.en['cond.title'] }),
    ).getAllByRole('button', { pressed: true });
    expect(pressed.map((b) => b.textContent)).toEqual([expect.stringMatching(/^Hold/)]);
  });

  it('a toggled-off condition is linkable too, and a bad value falls back', () => {
    const { router } = renderLesson(Lesson, { search: '?cond=circular' });
    act(() => {
      fireEvent.click(
        within(screen.getByRole('group', { name: strings.en['cond.title'] })).getByRole('button', {
          pressed: true,
        }),
      );
    });
    expect(router.state.location.search).toContain('cond=none');
    cleanup();
    renderLesson(Lesson, { search: '?case=nope&cond=bogus' });
    expect(screen.getByText(strings.en['cond.technique'])).toBeInTheDocument();
  });
});

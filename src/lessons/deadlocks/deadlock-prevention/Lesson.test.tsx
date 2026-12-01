import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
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
  it('draws same-direction edges of different threads on different curves', () => {
    const { container } = render(
      <LockGraph
        edges={[
          { from: 'a', to: 'b', thread: 0 },
          { from: 'a', to: 'b', thread: 1 },
        ]}
        cycle={null}
        t={(k) => k}
      />,
    );
    const paths = [...container.querySelectorAll('path[fill="none"]')].map((p) =>
      p.getAttribute('d'),
    );
    expect(paths).toHaveLength(2);
    expect(paths[0]).not.toBe(paths[1]);
    const labels = [...container.querySelectorAll('text')].filter((x) =>
      /^T\d$/.test(x.textContent ?? ''),
    );
    expect(labels[0]!.getAttribute('y')).not.toBe(labels[1]!.getAttribute('y'));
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

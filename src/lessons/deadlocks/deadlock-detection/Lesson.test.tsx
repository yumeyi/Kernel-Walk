import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/i18n/I18nProvider';
import { simulate } from './engine';
import { Stage } from './Stage';
import { afterEach, describe, expect, it } from 'vitest';
import { choose, renderLesson } from '../../_testRender';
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

// Fix16 M-U12-01: the recovery was plain useState and a switch dropped ?preset=, so a reload showed
// the first preset's data with "Detect only".
describe('deadlock-detection recovery in the URL', () => {
  const rec = strings.en['rec.label'];
  const lit = () =>
    screen
      .queryAllByRole('button', { pressed: true, hidden: true })
      .map((b) => b.textContent ?? '');
  it('a recovery that makes a preset lights that preset', () => {
    const { router } = renderLesson(Lesson, { search: '?preset=deadlock' });
    choose(document.body, rec, strings.en['mode.abortOne']);
    expect(router.state.location.search).toBe('?preset=abort-one');
    expect(lit()).toContain('Recover by aborting one victim at a time');
  });
  it('a recovery that is no preset keeps the preset data and survives a reload', () => {
    const first = renderLesson(Lesson, { search: '?preset=free' });
    choose(document.body, rec, strings.en['mode.abortOne']);
    const search = first.router.state.location.search;
    expect(search).toBe('?preset=free&recovery=abortOne');
    first.unmount();
    renderLesson(Lesson, { search });
    expect(lit()).toContain(strings.en['mode.abortOne']);
    expect(lit()).not.toContain('Five processes, three resource types: no deadlock');
  });
  it('drops a bogus recovery', async () => {
    const { router } = renderLesson(Lesson, { search: '?recovery=bogus' });
    await act(async () => {});
    expect(router.state.location.search).toBe('');
    expect(lit()).toContain(strings.en['mode.none']);
  });
  it('a preset click clears a hand-picked recovery', () => {
    const { router } = renderLesson(Lesson, { search: '?preset=free&recovery=abortAll' });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /P1 asks for one more A/, hidden: true }));
    });
    expect(router.state.location.search).toBe('?preset=deadlock');
  });
});

// Fix16 L-U12-04: at the verdict "none yet" read as if someone could still finish.
describe('deadlock-detection finish order at the verdict', () => {
  const ring = {
    allocation: [
      [1, 0],
      [0, 1],
    ],
    request: [
      [0, 1],
      [1, 0],
    ],
    available: [0, 0],
  };
  const t = (k: keyof typeof strings.en) => strings.en[k];
  it.each([
    [0, 'none yet'],
    [-1, 'nobody'],
  ])('step %i says %s', (i, text) => {
    const trace = simulate(ring, 'none');
    const st = trace.at(i)!.state;
    const { container } = render(
      <I18nProvider locale="en">
        <Stage state={st} t={t as never} />
      </I18nProvider>,
    );
    expect(st.order).toHaveLength(0);
    expect(container.textContent).toContain(`${strings.en['order.title']}${text}`);
  });
});

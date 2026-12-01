/** Test-only helper: render one lesson view the way the site does, and drive its player. */
import { act, fireEvent, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { I18nProvider } from '@/i18n/I18nProvider';
import { MESSAGES } from '@/i18n/messages';
import type { Locale } from '@/i18n/locales';

export function renderLesson(
  Lesson: React.ComponentType,
  { locale = 'en', search = '' }: { locale?: Locale; search?: string } = {},
) {
  const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
    initialEntries: [`/${locale}/lessons/x${search}`],
  });
  const r = render(
    <I18nProvider locale={locale}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return { ...r, router };
}

/** The player's scrub bar in either locale. */
const SCRUB = Object.values(MESSAGES)
  .map((m) => `input[type="range"][aria-label="${m['player.scrub']}"]`)
  .join(', ');

/** Moves the player to step `i` (0-based) with its scrub bar. */
export function stepTo(container: HTMLElement, i: number) {
  const scrub = container.querySelector<HTMLInputElement>(SCRUB);
  if (!scrub) throw new Error('no player');
  act(() => {
    fireEvent.change(scrub, { target: { value: String(i) } });
  });
}

/** Number of steps in the current trace. */
export function stepCount(container: HTMLElement): number {
  const scrub = container.querySelector<HTMLInputElement>(SCRUB);
  return scrub ? Number(scrub.max) + 1 : 0;
}

/** Clicks the aria-pressed button with this text inside the group labelled `group`. */
export function choose(container: HTMLElement, group: string | RegExp, text: string | RegExp) {
  const g = [...container.querySelectorAll<HTMLElement>('[role="group"][aria-label]')].find((x) => {
    const l = x.getAttribute('aria-label') ?? '';
    return typeof group === 'string' ? l === group : group.test(l);
  });
  const b = [...(g?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((x) => {
    const tx = x.textContent ?? '';
    return typeof text === 'string' ? tx === text : text.test(tx);
  });
  if (!b) throw new Error(`no button ${String(text)} in ${String(group)}`);
  act(() => {
    fireEvent.click(b);
  });
}

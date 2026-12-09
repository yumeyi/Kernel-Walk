import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { PRESET_SETTING_LESSONS as LESSONS, settingValues } from './_presetSettingLessons';

// Action-log lessons whose presets also pick a setting (mode, algorithm, scenario …): a setting
// chosen by hand is kept in the URL, and such a URL reopens with that setting and an empty log
// (M-synchronization-01).

function mount(Lesson: ComponentType, search: string) {
  const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
    initialEntries: [`/en/lessons/x${search}`],
  });
  const view = render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return { router, view };
}

describe('a setting chosen by hand survives a reload', () => {
  it.each(LESSONS)('%s', (_, Lesson, presets, strings, key) => {
    const en = strings.en as Record<string, string>;
    const first = presets[0] as Record<string, unknown>;
    const value = settingValues(strings, key).find((v) => v !== first[key])!;
    const group = () => screen.getByRole('group', { name: en[`${key}.label`] });

    const { router, view } = mount(Lesson, '');
    fireEvent.click(within(group()).getByRole('button', { name: en[`${key}.${value}`] }));
    expect(router.state.location.search).toContain(`${key}=${value}`);
    expect(router.state.location.search).not.toContain('preset=');
    const search = router.state.location.search;
    view.unmount();

    mount(Lesson, search);
    expect(within(group()).getByRole('button', { name: en[`${key}.${value}`] })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const labels = new Set(presets.map((p) => (p as { label: { en: string } }).label.en));
    const lit = screen
      .queryAllByRole('button', { pressed: true, hidden: true })
      .filter((b) => labels.has(b.textContent ?? ''));
    expect(lit).toEqual([]);
    expect(document.querySelector('span[aria-live="off"]')?.textContent).toMatch(/of 1$/);
  });
});

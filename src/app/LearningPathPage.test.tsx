import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { LESSONS } from '@/lessons/registry';
import { LearningPathPage } from './LearningPathPage';

function mount(entry: string) {
  const router = createMemoryRouter([{ path: '/:lang/path', element: <LearningPathPage /> }], {
    initialEntries: [entry],
  });
  return render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('LearningPathPage', () => {
  it('shows every lesson, and narrows to a target via ?target=', async () => {
    const user = userEvent.setup();
    mount('/en/path');
    expect(screen.getByText(`${LESSONS.length} lessons`)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox'), 'cpu-scheduler');
    const n = screen.getByText(/^\d+ lessons$/).textContent!;
    expect(Number.parseInt(n)).toBeLessThan(LESSONS.length);
  });

  it('ignores an unknown target', () => {
    mount('/en/path?target=nope');
    expect(screen.getByText(`${LESSONS.length} lessons`)).toBeInTheDocument();
  });
});

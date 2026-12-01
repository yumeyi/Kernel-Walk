import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useWideLayout } from './layoutWidth';
import { LocaleLayout } from './LocaleLayout';
import { routes } from './router';

function WideStub() {
  const [wide, setWide] = useState(true);
  useWideLayout(wide);
  return (
    <button type="button" onClick={() => setWide((v) => !v)}>
      ToggleWidth
    </button>
  );
}

function mountAt(initialEntry: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/:lang',
        element: <LocaleLayout />,
        children: [
          { index: true, element: <div>HomeStub</div> },
          { path: 'system', element: <WideStub /> },
          { path: ':chapterId/:lessonId', element: <div>LessonStub</div> },
          { path: '*', element: <div>NotFoundStub</div> },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );
  const view = render(<RouterProvider router={router} />);
  return { router, ...view };
}

describe('LocaleLayout', () => {
  it('skip link focuses #main without navigating away from the current lesson', async () => {
    const user = userEvent.setup();
    const { router } = mountAt('/en/cpu-scheduling/cpu-scheduler?preset=srtf');
    expect(screen.getByText('LessonStub')).toBeInTheDocument();

    const skip = screen.getByRole('link', { name: 'Skip to content' });
    await user.click(skip);

    expect(router.state.location.pathname).toBe('/en/cpu-scheduling/cpu-scheduler');
    expect(router.state.location.search).toBe('?preset=srtf');
    expect(document.activeElement).toBe(document.getElementById('main'));
  });

  it('preserves valid chapter path and search params when locale prefix is omitted', () => {
    localStorage.setItem('osx.locale', 'en');
    const { router } = mountAt('/cpu-scheduling/cpu-scheduler?preset=rr');
    expect(router.state.location.pathname).toBe('/en/cpu-scheduling/cpu-scheduler');
    expect(router.state.location.search).toBe('?preset=rr');
    expect(screen.getByText('LessonStub')).toBeInTheDocument();
  });

  it('replaces an unknown locale prefix while preserving the rest of the path and search', () => {
    localStorage.setItem('osx.locale', 'zh-TW');
    const { router } = mountAt('/zh/hardware/interrupts?scenario=nested');
    expect(router.state.location.pathname).toBe('/zh-TW/hardware/interrupts');
    expect(router.state.location.search).toBe('?scenario=nested');
  });

  it.each(['system', 'glossary', 'path'])(
    'keeps the top-level %s page when the locale is omitted',
    (p) => {
      localStorage.setItem('osx.locale', 'zh-TW');
      const { router } = mountAt(`/${p}?scenario=timer`);
      expect(router.state.location.pathname).toBe(`/zh-TW/${p}`);
      expect(router.state.location.search).toBe('?scenario=timer');
    },
  );

  it('expands #main beyond max-w-7xl when a child calls useWideLayout and restores on reset/unmount', async () => {
    const user = userEvent.setup();
    const { router } = mountAt('/en/system');
    const main = document.getElementById('main')!;
    expect(main).toHaveClass('max-w-[2400px]');
    expect(main).not.toHaveClass('max-w-7xl');

    await user.click(screen.getByRole('button', { name: 'ToggleWidth' }));
    expect(main).toHaveClass('max-w-7xl');

    await user.click(screen.getByRole('button', { name: 'ToggleWidth' }));
    expect(main).toHaveClass('max-w-[2400px]');

    await act(async () => {
      await router.navigate('/en');
    });
    await waitFor(() => expect(main).toHaveClass('max-w-7xl'));
  });
});

describe('root redirect', () => {
  it('keeps the query string (e.g. #/?view=map)', async () => {
    localStorage.setItem('osx.locale', 'en');
    const router = createMemoryRouter(routes, { initialEntries: ['/?view=map'] });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(router.state.location.pathname).toBe('/en'));
    expect(router.state.location.search).toBe('?view=map');
  });

  it('collapses repeated slashes instead of showing the router error page', async () => {
    const router = createMemoryRouter(routes, { initialEntries: ['//zh-TW/glossary?q=x'] });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(router.state.location.pathname).toBe('/zh-TW/glossary'));
    expect(router.state.location.search).toBe('?q=x');
  });
});

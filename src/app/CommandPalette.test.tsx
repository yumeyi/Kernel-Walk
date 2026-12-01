import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { CommandPalette } from './CommandPalette';

function Probe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function mount(open = true, onClose = vi.fn()) {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <I18nProvider locale="en">
            <CommandPalette open={open} onClose={onClose} />
            <Probe />
          </I18nProvider>
        ),
      },
    ],
    { initialEntries: ['/en'] },
  );
  render(<RouterProvider router={router} />);
  return { onClose, user: userEvent.setup(), loc: () => screen.getByTestId('loc').textContent };
}

describe('CommandPalette', () => {
  it('filters lessons, scenarios, and glossary terms and navigates on Enter', async () => {
    const { user, onClose, loc } = mount(true);
    const input = screen.getByRole('combobox');
    await user.type(input, 'bankers');
    expect(screen.getByRole('option', { name: /Deadlock Avoidance: Banker/i })).toBeInTheDocument();

    await user.keyboard('{ArrowDown}{ArrowUp}{Enter}');
    expect(onClose).toHaveBeenCalled();
    expect(loc()).toBe('/en/deadlocks/bankers-algorithm');
  });

  it('closes on Escape', async () => {
    const { user, onClose } = mount(true);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('matches lesson numbers exactly and offers every result', async () => {
    const { user } = mount(true);
    const input = screen.getByRole('combobox');
    await user.type(input, '8.2');
    const options = screen.getAllByRole('option').map((o) => o.textContent ?? '');
    expect(options.some((o) => o.includes('CPU Scheduling Simulator'))).toBe(true);
    expect(options.some((o) => /(^|\D)18\.2/.test(o))).toBe(false);

    await user.clear(input);
    await user.type(input, 'process');
    // more than eight lessons mention processes: a row leads to all of them
    expect(screen.getAllByRole('option', { name: /Show all \d+ results/ }).length).toBeGreaterThan(
      0,
    );
  });
});

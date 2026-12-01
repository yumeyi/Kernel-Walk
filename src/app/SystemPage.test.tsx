import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import SystemPage from './SystemPage';

const originalMatchMedia = window.matchMedia;
function mockMatchMedia(wide: boolean) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes('1536px') ? wide : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}
afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

function Probe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function mount(entry: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/:lang/system',
        element: (
          <>
            <SystemPage />
            <Probe />
          </>
        ),
      },
      { path: '/:lang/*', element: <Probe /> },
    ],
    { initialEntries: [entry] },
  );
  render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return { user: userEvent.setup(), loc: () => screen.getByTestId('loc').textContent, router };
}

const position = () => screen.getByText(/^Step \d+ of \d+$/).textContent;
const lessons = () => screen.getByText('Used in this step').closest('aside')!;

const RF = '/en/system?scenario=read-file';

describe('SystemPage', () => {
  it('starts with the boot scenario: no situation picker, no message before power-on', () => {
    mount('/en/system');
    expect(screen.getByRole('heading', { level: 1, name: 'System in Motion' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Boot', pressed: true })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Situation' })).toBeNull();
    expect(position()).toMatch(/^Step 1 of \d+$/);
    expect(screen.getByText('fetch 0xFFFFFFF0')).toBeInTheDocument();
    expect(screen.getByText('CPU 0 → Firmware (UEFI)')).toBeInTheDocument();
  });

  it('switches scenario in one URL update, dropping the old variant and step', async () => {
    const { user, loc } = mount(`${RF}&variant=hit&step=3`);
    await user.click(screen.getByRole('button', { name: 'Timer interrupt' }));
    expect(loc()).toBe('/en/system?scenario=timer');
    expect(position()).toMatch(/^Step 1 of /);
    expect(
      screen.getByRole('button', { name: 'Switch to next process', pressed: true }),
    ).toBeInTheDocument();
  });

  it('names RAM regions and CPU parts in the caption', () => {
    mount('/en/system?scenario=memory-access&variant=tlbMiss&step=3');
    expect(screen.getByText('CPU 0 TLB → Page table')).toBeInTheDocument();
  });

  it('keeps the step in the URL and restores it', async () => {
    const { user, loc } = mount(`${RF}&step=7`);
    expect(position()).toBe('Step 7 of 18');
    expect(loc()).toBe('/en/system?scenario=read-file&step=7');
    expect(screen.getByText('MMIO write: SQ doorbell')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next step' }));
    expect(loc()).toBe('/en/system?scenario=read-file&step=8');
    await user.click(screen.getByRole('button', { name: 'First step' }));
    expect(loc()).toBe('/en/system?scenario=read-file');
  });

  it('links each step’s lessons to the lesson pages', async () => {
    const { user, loc } = mount(`${RF}&step=2`);
    const link = within(lessons()).getAllByRole('link', { name: /The System-Call Path/ })[0]!;
    expect(link).toHaveAttribute('href', '/en/kernel-interface/system-call-path');
    expect(
      within(lessons()).getByText('How a program enters the kernel and returns.'),
    ).toBeVisible();
    await user.click(link);
    expect(loc()).toBe('/en/kernel-interface/system-call-path');
  });

  it('switches variant and cores, resetting to the first step', async () => {
    const { user, loc } = mount(`${RF}&step=5`);
    await user.click(screen.getByRole('button', { name: 'Already in page cache' }));
    expect(loc()).toBe('/en/system?scenario=read-file&variant=hit');
    expect(position()).toBe('Step 1 of 7');
    await user.click(screen.getByRole('button', { name: 'Dual core' }));
    expect(loc()).toBe('/en/system?scenario=read-file&variant=hit&cores=2');
    expect(screen.getByText('CPU 1')).toBeInTheDocument();
  });

  it('ignores invalid parameters', () => {
    mount('/en/system?scenario=nope&variant=x&cores=9&step=abc');
    expect(screen.getByRole('button', { name: 'Boot', pressed: true })).toBeInTheDocument();
    expect(position()).toMatch(/^Step 1 of /);
    expect(screen.queryByText('CPU 1')).toBeNull();
  });

  it('drops invalid parameters from the URL and writes back the step on screen', async () => {
    const { loc } = mount('/en/system?scenario=nope&variant=x&cores=9&step=abc&detail=7');
    await waitFor(() => expect(loc()).toBe('/en/system'));
  });

  it('writes back the step on screen for a fractional step', async () => {
    const { loc } = mount(`${RF}&step=2.7`);
    await waitFor(() => expect(loc()).toBe('/en/system?scenario=read-file&step=2'));
    expect(position()).toMatch(/^Step 2 of /);
  });

  it.each([
    [1, 'Firmware at the reset vector (real mode · ring 0)'],
    [3, 'Firmware (64-bit long mode · ring 0)'],
  ])('boot step %i shows the firmware CPU mode it runs in (M-system-in-motion-02)', (step, cs) => {
    mount(`/en/system?scenario=boot&step=${step}&detail=1`);
    expect(screen.getAllByText(cs).length).toBeGreaterThan(0);
  });

  it('detailed view adds the change list and the CPU, process, memory and time panels', async () => {
    const { user, loc } = mount(`${RF}&step=2`);
    expect(screen.queryByRole('tab')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Detailed view' }));
    expect(loc()).toBe('/en/system?scenario=read-file&step=2&detail=1');
    expect(screen.getByText('What changed in this step')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Lessons',
      'CPU',
      'Processes',
      'Memory',
      'Time & counts',
    ]);
    await user.click(screen.getByRole('tab', { name: 'CPU' }));
    expect(within(screen.getByRole('tabpanel')).getByText('0x0 (SYS_read)')).toBeInTheDocument();
    expect(screen.getByText('CPL 0 · ring 0 (kernel)')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Processes' }));
    expect(screen.getByText('PCB (Linux: task_struct)')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Memory' }));
    expect(screen.getByText(/Saved on P1 · cat’s kernel stack/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Time & counts' }));
    expect(screen.getByText('System calls')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Lessons' }));
    expect(screen.getByText('Observe it on Linux', { exact: false })).toBeDefined();
  });

  it('clicking a diagram component opens the inspector and switches detail tabs', async () => {
    const { user } = mount(`${RF}&step=2&detail=1`);
    await user.click(screen.getByRole('button', { name: 'CPU 0' }));
    expect(screen.getByRole('region', { name: 'Selected component' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'CPU' })).toHaveAttribute('aria-selected', 'true');
  });

  it('expands all 4 detail panels in a 2x2 grid on wide viewports and supports toggling back to tabs', async () => {
    mockMatchMedia(true);
    const { user } = mount(`${RF}&step=2&detail=1`);
    expect(screen.queryByRole('tab')).toBeNull();
    const grid = screen.getByTestId('detail-grid');
    expect(within(grid).getByRole('heading', { name: 'CPU' })).toBeInTheDocument();
    expect(within(grid).getByRole('heading', { name: 'Processes' })).toBeInTheDocument();
    expect(within(grid).getByRole('heading', { name: 'Memory' })).toBeInTheDocument();
    expect(within(grid).getByRole('heading', { name: 'Time & counts' })).toBeInTheDocument();
    expect(within(grid).getByText('0x0 (SYS_read)')).toBeInTheDocument();
    expect(within(grid).getByText('PCB (Linux: task_struct)')).toBeInTheDocument();
    expect(within(grid).getByText(/Saved on P1 · cat’s kernel stack/)).toBeInTheDocument();
    expect(within(grid).getByText('System calls')).toBeInTheDocument();
    expect(screen.getByText('Used in this step').closest('aside')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'CPU 0' }));
    expect(screen.getByRole('button', { name: 'Jump to CPU' })).toBeInTheDocument();
    const cpuCard = within(grid).getByRole('heading', { name: 'CPU' }).closest('article')!;
    expect(cpuCard).toHaveClass('ring-2');

    const expandButton = () => screen.getByRole('button', { name: 'All panels' });
    expect(expandButton()).toHaveAttribute('aria-pressed', 'true');
    await user.click(expandButton());
    expect(expandButton()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByRole('tab')).toHaveLength(5);
    expect(screen.queryByTestId('detail-grid')).toBeNull();

    await user.click(expandButton());
    expect(expandButton()).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('detail-grid')).toBeInTheDocument();
  });

  it('switches Memory panel CPU when inspecting CPU 1 L1/L2 or clicking CPU buttons', async () => {
    const { user } = mount('/en/system?scenario=lock-contention&cores=2&step=2&detail=1');
    await user.click(screen.getByRole('button', { name: 'CPU 1 L1/L2' }));
    expect(screen.getByRole('tab', { name: 'Memory' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Cache lines of CPU 1 (L1/L2)')).toBeInTheDocument();

    const cpuGroup = screen.getByRole('group', { name: 'CPU for TLB and cache' });
    await user.click(within(cpuGroup).getByRole('button', { name: 'CPU 0' }));
    expect(screen.getByText('Cache lines of CPU 0 (L1/L2)')).toBeInTheDocument();
    expect(within(screen.getByRole('tabpanel')).getByText(/invalidated/)).toBeInTheDocument();
  });

  it('shows gcc address space in Timer Memory panel instead of empty-process fallback', async () => {
    const { user } = mount('/en/system?scenario=timer&detail=1');
    await user.click(screen.getByRole('tab', { name: 'Memory' }));
    expect(screen.getByText(/Address space of P1 · gcc/)).toBeInTheDocument();
    expect(screen.queryByText('No user process is involved yet.')).toBeNull();
  });

  it('draws intra-CPU message paths in an overlay inside the CPU box', () => {
    const { container } = renderWithRouter(
      '/en/system?scenario=memory-access&variant=tlbHit&step=3',
    );
    expect(container.querySelectorAll('path[data-intra-message="data"]')).toHaveLength(1);
  });

  it('deselecting a component closes the inspector without changing tabs or CPU selection', async () => {
    const { user } = mount('/en/system?scenario=lock-contention&cores=2&step=2&detail=1');
    await user.click(screen.getByRole('button', { name: 'CPU 1 L1/L2' }));
    expect(screen.getByRole('region', { name: 'Selected component' })).toBeInTheDocument();
    const cpuGroup = screen.getByRole('group', { name: 'CPU for TLB and cache' });
    await user.click(within(cpuGroup).getByRole('button', { name: 'CPU 0' }));
    await user.click(screen.getByRole('tab', { name: 'Lessons' }));

    await user.click(screen.getByRole('button', { name: 'CPU 1 L1/L2' }));
    expect(screen.queryByRole('region', { name: 'Selected component' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Lessons' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Memory' }));
    expect(screen.getByText('Cache lines of CPU 0 (L1/L2)')).toBeInTheDocument();
  });

  it('clears the inspector automatically when an inspected process becomes absent', async () => {
    const { user } = mount('/en/system?scenario=run-program&step=3');
    await user.click(screen.getByRole('button', { name: 'P2 · bash (child)' }));
    expect(screen.getByRole('region', { name: 'Selected component' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous step' }));
    expect(screen.queryByRole('region', { name: 'Selected component' })).toBeNull();
  });

  it('maps ram.kernel, PCBs, and futex inspector metadata to the expected tabs and lessons', async () => {
    const { user } = mount('/en/system?scenario=read-file&step=2&detail=1');
    await user.click(screen.getByRole('button', { name: 'Kernel' }));
    const region = screen.getByRole('region', { name: 'Selected component' });
    expect(within(region).getByRole('link', { name: /Kernel Architectures/ })).toBeInTheDocument();
    expect(within(region).queryByRole('link', { name: /Paging & Address Translation/ })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Run a program' }));
    await user.click(screen.getByRole('button', { name: 'PCBs' }));
    expect(screen.getByRole('tab', { name: 'Processes' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Lock contention' }));
    await user.click(screen.getByRole('button', { name: 'Futex / wait queue' }));
    expect(
      within(screen.getByRole('region', { name: 'Selected component' })).getByRole('link', {
        name: /Synchronization in the Kernel/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Processes' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Syscall entry' }));
    expect(screen.getByRole('tab', { name: 'CPU' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('button', { name: 'NVMe SSD' }));
    expect(screen.getByRole('tab', { name: 'Processes' })).toHaveAttribute('aria-selected', 'true');
  });

  it('supports returning to Follow-the-step in MemoryPanel and resets selections on scenario switch', async () => {
    const { user } = mount('/en/system?scenario=timer&detail=1');
    await user.click(screen.getByRole('tab', { name: 'Memory' }));
    const procGroup = screen.getByRole('group', { name: 'Process address space to show' });
    const followBtn = within(procGroup).getByRole('button', { name: 'Follow the step (P1 · gcc)' });
    expect(followBtn).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(procGroup).getByRole('button', { name: 'P2 · music player' }));
    expect(screen.getByText(/Address space of P2 · music player/)).toBeInTheDocument();
    await user.click(followBtn);
    expect(followBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Address space of P1 · gcc/)).toBeInTheDocument();

    // Manual CPU selection from another scenario is cleared when switching scenarios.
    await user.click(within(procGroup).getByRole('button', { name: 'P2 · music player' }));
    await user.click(screen.getByRole('button', { name: 'Lock contention' }));
    await user.click(screen.getByRole('button', { name: 'Dual core' }));
    const cpuGroup = screen.getByRole('group', { name: 'CPU for TLB and cache' });
    await user.click(within(cpuGroup).getByRole('button', { name: 'CPU 0' }));
    await user.click(screen.getByRole('button', { name: 'Timer interrupt' }));
    expect(screen.getByRole('button', { name: 'Follow the step (P1 · gcc)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Follow the step (CPU 0)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('preserves ?step=N when navigating directly to another scenario with the same step number', async () => {
    const { loc, router } = mount('/en/system?scenario=read-file&step=3');
    expect(position()).toBe('Step 3 of 18');
    await act(async () => {
      await router.navigate('/en/system?scenario=memory-access&step=3');
    });
    expect(loc()).toBe('/en/system?scenario=memory-access&step=3');
    expect(position()).toBe('Step 3 of 4');
  });

  it('adapts TimeScaleBar legend to boot duration and updates TimePanel note on scale toggle', async () => {
    const { user } = mount('/en/system?scenario=boot&detail=1');
    expect(screen.getByText('1 ns → 10 s (log)')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Time & counts' }));
    expect(screen.getByText(/Bar widths use a logarithmic scale/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Linear' }));
    expect(screen.getByText(/Bars are drawn to scale/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Read a file' }));
    expect(screen.getByText('1 ns → 100 ms (log)')).toBeInTheDocument();
  });

  it('highlights step-0 CPU changes and new execve stack rows in detail panels', async () => {
    const { user } = mount('/en/system?scenario=boot&detail=1');
    await user.click(screen.getByRole('tab', { name: 'CPU' }));
    const ripCell = screen.getByText('0xfff0 <reset_vector>');
    expect(ripCell).toHaveClass('font-semibold', 'text-accent');
    expect(ripCell.nextElementSibling).toHaveClass('line-through');

    await user.click(screen.getByRole('button', { name: 'Run a program' }));
    for (let i = 0; i < 7; i++) await user.click(screen.getByRole('button', { name: 'Next step' }));
    expect(position()).toBe('Step 8 of 15');
    await user.click(screen.getByRole('tab', { name: 'Memory' }));
    expect(screen.getByText('[stack]').closest('tr')).toHaveClass('bg-accent/10');
  });

  it('uses firmware privilege label, saves copied pt_regs for new P2, and avoids duplicating scheduler vs ready process', async () => {
    const bootMount = mount('/en/system?scenario=boot&detail=1');
    await bootMount.user.click(screen.getByRole('tab', { name: 'CPU' }));
    expect(
      screen.getByText('Firmware at the reset vector (real mode · ring 0)'),
    ).toBeInTheDocument();
    expect(screen.queryByText('CPL 0 · ring 0 (kernel)')).toBeNull();

    await bootMount.user.click(screen.getByRole('button', { name: 'Run a program' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Dual core' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Next step' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Next step' }));
    expect(position()).toBe('Step 3 of 15');
    const p2Box = screen.getByRole('button', { name: 'P2 · bash (child)' });
    expect(p2Box).toHaveTextContent('New');
    expect(p2Box).not.toHaveTextContent('on CPU');
    await bootMount.user.click(screen.getByRole('tab', { name: 'Processes' }));
    const p2Card = within(screen.getByRole('tabpanel'))
      .getByRole('heading', { name: 'P2 · bash (child)' })
      .closest('article')!;
    expect(within(p2Card).getByText('saved in the PCB')).toBeInTheDocument();
    expect(within(p2Card).queryByText('not yet set up')).toBeNull();
    expect(within(p2Card).getByText('CPU').nextElementSibling).toHaveTextContent('—');

    // Step 4 (rp.enqueue.2 on 1 core): P2 transitions New -> Ready, registers stay 'saved in the PCB' (not highlighted as changed).
    await bootMount.user.click(screen.getByRole('button', { name: 'Single core' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Next step' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Next step' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Next step' }));
    expect(position()).toBe('Step 4 of 15');
    const p2CardStep4 = within(screen.getByRole('tabpanel'))
      .getByRole('heading', { name: 'P2 · bash (child)' })
      .closest('article')!;
    expect(within(p2CardStep4).getByText('saved in the PCB')).not.toHaveClass('text-accent');

    await bootMount.user.click(screen.getByRole('button', { name: 'Timer interrupt' }));
    await bootMount.user.click(screen.getByRole('button', { name: 'Single core' }));
    for (let i = 0; i < 4; i++) {
      await bootMount.user.click(screen.getByRole('button', { name: 'Next step' }));
    }
    expect(position()).toBe('Step 5 of 9');
    const queuesSec = screen.getByRole('heading', { name: 'Queues' }).closest('section')!;
    const cpu0Queue = within(queuesSec).getByText('CPU 0').parentElement!;
    expect(cpu0Queue).toHaveTextContent('Current: scheduler (switching)');
    expect(cpu0Queue).toHaveTextContent('Ready queue: P1 · gcc, P2 · music player');
  });
});

function renderWithRouter(entry: string) {
  const router = createMemoryRouter([{ path: '/:lang/system', element: <SystemPage /> }], {
    initialEntries: [entry],
  });
  return render(
    <I18nProvider locale="en">
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('SystemPage event markers', () => {
  it('jumps between interrupt steps with the event buttons', async () => {
    const { user } = mount(RF);
    await user.click(
      screen.getByRole('button', { name: /^Next event: interrupt \/ exception: MSI-X/ }),
    );
    expect(screen.getByText('MSI-X → local APIC', { selector: 'code' })).toBeInTheDocument();
    expect(position()).toMatch(/^Step (\d+) of 18$/);
  });
});

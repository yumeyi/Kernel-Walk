import { render as rtlRender, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { parseMarkedCode } from '@/engine/code';
import { CodePanel } from './CodePanel';
import { Player } from './Player';
import { ConventionsContext } from './conventionsContext';
import { Workbench } from './Workbench';

// The components read site strings, so they need the i18n provider.
const render = (ui: React.ReactElement) =>
  rtlRender(ui, {
    wrapper: ({ children }) => <I18nProvider locale="en">{children}</I18nProvider>,
  });

describe('Workbench', () => {
  it('appends the lesson conventions as the last side tab', async () => {
    const user = userEvent.setup();
    render(
      <ConventionsContext.Provider value={<p>Ties go to the lower PID.</p>}>
        <Workbench
          stage={<div>Stage</div>}
          panels={[{ id: 'code', label: 'Code', content: <div>CodeBody</div> }]}
        />
      </ConventionsContext.Provider>,
    );
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Code', 'Conventions']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    await user.click(tabs[1]!);
    expect(screen.getByText('Ties go to the lower PID.')).toBeVisible();
  });

  it('hides the tab bar when there is only one side panel', () => {
    render(
      <Workbench
        stage={<div>Stage</div>}
        panels={[{ id: 'inputs', label: 'Inputs', content: <div>Form</div> }]}
      />,
    );
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByText('Inputs')).toBeInTheDocument();
  });

  it('supports keyboard ArrowRight/ArrowLeft/Home/End tab navigation and fires onPanelChange', async () => {
    const user = userEvent.setup();
    const onPanelChange = vi.fn();
    render(
      <Workbench
        stage={<div>Stage</div>}
        onPanelChange={onPanelChange}
        panels={[
          { id: 'code', label: 'Code', content: <div>CodeBody</div> },
          { id: 'metrics', label: 'Metrics', content: <div>MetricsBody</div> },
          { id: 'inputs', label: 'Inputs', content: <div>InputsBody</div> },
        ]}
      />,
    );
    const codeTab = screen.getByRole('tab', { name: 'Code' });
    const metricsTab = screen.getByRole('tab', { name: 'Metrics' });
    const inputsTab = screen.getByRole('tab', { name: 'Inputs' });

    codeTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(metricsTab).toHaveAttribute('aria-selected', 'true');
    expect(onPanelChange).toHaveBeenCalledWith('metrics');
    expect(document.activeElement).toBe(metricsTab);

    await user.keyboard('{End}');
    expect(inputsTab).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(inputsTab);

    await user.keyboard('{Home}');
    expect(codeTab).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(codeTab);
  });

  it('does not trigger Player global shortcuts while navigating Workbench tabs with keyboard', async () => {
    const user = userEvent.setup();
    const player = {
      index: 1,
      length: 5,
      playing: false,
      speed: 1 as const,
      atStart: false,
      atEnd: false,
      setSpeed: vi.fn(),
      play: vi.fn(),
      pause: vi.fn(),
      toggle: vi.fn(),
      next: vi.fn(),
      prev: vi.fn(),
      first: vi.fn(),
      last: vi.fn(),
      seek: vi.fn(),
    };
    render(
      <I18nProvider locale="en">
        <Workbench
          stage={<div>Stage</div>}
          controls={<Player player={player} />}
          panels={[
            { id: 'code', label: 'Code', content: <div>CodeBody</div> },
            { id: 'metrics', label: 'Metrics', content: <div>MetricsBody</div> },
          ]}
        />
      </I18nProvider>,
    );

    const codeTab = screen.getByRole('tab', { name: 'Code' });
    const metricsTab = screen.getByRole('tab', { name: 'Metrics' });
    codeTab.focus();

    await user.keyboard('{ArrowRight}{ArrowLeft}{End}{Home}');
    expect(codeTab).toHaveAttribute('aria-selected', 'true');
    expect(metricsTab).toHaveAttribute('aria-selected', 'false');
    expect(player.next).not.toHaveBeenCalled();
    expect(player.prev).not.toHaveBeenCalled();
    expect(player.first).not.toHaveBeenCalled();
    expect(player.last).not.toHaveBeenCalled();

    // Confirm Player window listener is active when focus is not on a tab.
    (document.activeElement as HTMLElement)?.blur();
    await user.keyboard('{ArrowRight}');
    expect(player.next).toHaveBeenCalledTimes(1);
  });

  it('mirrors the current code lines under the stage for phones and jumps to the listing', async () => {
    const user = userEvent.setup();
    const code = parseMarkedCode(`int a = 1;\n    a = a + 1;   /* add */ //@inc\nreturn a;`);
    const panels = (active: string[]) => [
      { id: 'other', label: 'Other', content: <div>OtherBody</div> },
      {
        id: 'code',
        label: 'Code',
        content: <CodePanel code={code} active={active} title="demo.c" />,
      },
    ];
    const { rerender } = render(
      <I18nProvider locale="en">
        <Workbench stage={<div>Stage</div>} narration="n" panels={panels(['inc'])} />
      </I18nProvider>,
    );
    expect(await screen.findByText('Current code')).toBeInTheDocument();
    expect(screen.getByText('· demo.c')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Full listing' }));
    expect(screen.getByRole('tab', { name: 'Code' })).toHaveAttribute('aria-selected', 'true');

    rerender(
      <I18nProvider locale="en">
        <Workbench stage={<div>Stage</div>} narration="n" panels={panels([])} />
      </I18nProvider>,
    );
    expect(screen.queryByText('Current code')).not.toBeInTheDocument();
  });

  it('supports controlled activePanel switching', () => {
    const { rerender } = render(
      <Workbench
        stage={<div>Stage</div>}
        activePanel="code"
        panels={[
          { id: 'code', label: 'Code', content: <div>CodeBody</div> },
          { id: 'metrics', label: 'Metrics', content: <div>MetricsBody</div> },
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Code' })).toHaveAttribute('aria-selected', 'true');
    rerender(
      <Workbench
        stage={<div>Stage</div>}
        activePanel="metrics"
        panels={[
          { id: 'code', label: 'Code', content: <div>CodeBody</div> },
          { id: 'metrics', label: 'Metrics', content: <div>MetricsBody</div> },
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Metrics' })).toHaveAttribute('aria-selected', 'true');
  });
});

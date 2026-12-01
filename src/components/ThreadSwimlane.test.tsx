import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ThreadSwimlane } from './ThreadSwimlane';

describe('ThreadSwimlane', () => {
  const lanes = [
    { id: '0', label: 'T1', colorIdx: 0 },
    { id: '1', label: 'T2', colorIdx: 1 },
  ];

  it('shows an empty hint when there are no events', () => {
    render(
      <I18nProvider locale="en">
        <ThreadSwimlane lanes={lanes} events={[]} activeStep={0} />
      </I18nProvider>,
    );
    expect(screen.getByText(/step or click an action/i)).toBeInTheDocument();
  });

  it('marks the active step and seeks on click', () => {
    const onSeek = vi.fn();
    render(
      <I18nProvider locale="en">
        <ThreadSwimlane
          lanes={lanes}
          events={[
            { laneId: '0', label: 'load', tone: 'normal' },
            { laneId: '1', label: 'cs', tone: 'ok' },
            { laneId: '0', label: 'wait', tone: 'warn' },
          ]}
          activeStep={2}
          onSeek={onSeek}
        />
      </I18nProvider>,
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    // Cells are numbered by action; action n leads to the player's step n + 1 (index n).
    const step1 = screen.getByRole('button', { name: /Action 1/i });
    const step2 = screen.getByRole('button', { name: /Action 2/i });
    const step3 = screen.getByRole('button', { name: /Action 3/i });
    expect(screen.queryByRole('button', { name: /Step \d/i })).toBeNull();
    expect(step2).toHaveAttribute('aria-current', 'step');
    expect(step1).not.toHaveAttribute('aria-current');

    fireEvent.click(step3);
    expect(onSeek).toHaveBeenCalledWith(3);
  });
});

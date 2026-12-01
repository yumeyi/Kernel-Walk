import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ProgressSummary } from './ProgressSummary';

const mount = (visited: number, onReset = vi.fn()) => {
  render(
    <I18nProvider locale="en">
      <ProgressSummary visited={visited} passed={1} total={152} onReset={onReset} />
    </I18nProvider>,
  );
  return onReset;
};

describe('ProgressSummary', () => {
  it('summarizes progress and resets only after confirmation', async () => {
    const user = userEvent.setup();
    const onReset = mount(3);
    expect(screen.getByText(/3 of 152 lessons opened · 1 quizzes passed/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reset progress' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onReset).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Reset progress' }));
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('renders nothing before any lesson is opened', () => {
    render(
      <I18nProvider locale="en">
        <ProgressSummary visited={0} passed={0} total={152} onReset={() => undefined} />
      </I18nProvider>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

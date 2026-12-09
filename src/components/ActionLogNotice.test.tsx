import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ActionLogNotice } from './ActionLogNotice';
import type { ActionLog } from './useActionLog';

const log = (over: Partial<ActionLog>): ActionLog => ({
  discarded: 0,
  discardCause: 'branch',
  restore: () => {},
  canDispatch: true,
  replay: null,
  ...over,
});
const show = (l: ActionLog, limit?: number) =>
  render(
    <I18nProvider locale="en">
      <ActionLogNotice log={l} limit={limit} />
    </I18nProvider>,
  );

describe('ActionLogNotice', () => {
  it('tells an undo from a branch (L-shared-07)', () => {
    show(log({ discarded: 3, discardCause: 'undo' }));
    expect(
      screen.getByText('Undone: 3 steps from this point on were dropped.'),
    ).toBeInTheDocument();
  });

  it('uses the singular when one step was dropped', () => {
    show(log({ discarded: 1, discardCause: 'undo' }));
    expect(screen.getByText('Undone: 1 step from this point on was dropped.')).toBeInTheDocument();
  });

  it('falls back to the base string in zh-TW, which defines no `.one`', () => {
    render(
      <I18nProvider locale="zh-TW">
        <ActionLogNotice log={log({ discarded: 1 })} />
      </I18nProvider>,
    );
    expect(screen.getByText('從這一步開始新的分支，已捨棄後面 1 步。')).toBeInTheDocument();
  });

  it('says why the buttons are disabled once the log is full (L-synchronization-03)', () => {
    show(log({ canDispatch: false }), 40);
    expect(
      screen.getByText('Action limit reached (40). Undo or clear to continue.'),
    ).toBeInTheDocument();
  });

  it('says how long a loaded counterexample is and jumps to its end (S-synchronization-01)', () => {
    let jumped = false;
    show(log({ replay: { steps: 7, toEnd: () => (jumped = true) } }));
    expect(
      screen.getByText(
        'Loaded a run of 7 actions. Press Play or step through it to see how it ends.',
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Jump to the end' }));
    expect(jumped).toBe(true);
  });

  // Fix16 L-U00-05 / L-U10-08: the count is of actions; the player shows one step more (step 0),
  // so "a 7-step run" next to "Step 1 of 8" read as a mismatch.
  it('counts the loaded run in actions, in both locales', () => {
    show(log({ replay: { steps: 1, toEnd: () => {} } }));
    expect(
      screen.getByText(
        'Loaded a run of 1 action. Press Play or step through it to see how it ends.',
      ),
    ).toBeInTheDocument();
    render(
      <I18nProvider locale="zh-TW">
        <ActionLogNotice log={log({ replay: { steps: 6, toEnd: () => {} } })} />
      </I18nProvider>,
    );
    expect(
      screen.getByText('已載入 6 個動作的執行順序。按「播放」或逐步前進，看最後的結果。'),
    ).toBeInTheDocument();
  });

  it('says nothing about the limit while actions are still possible', () => {
    const { container } = show(log({}), 40);
    expect(container.textContent).toBe('');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { Note } from './Note';
import { TryItJumpContext } from './tryItContext';

describe('Note', () => {
  it('gives try-it callouts a button back to the simulator on a lesson page', async () => {
    const jump = vi.fn();
    render(
      <I18nProvider locale="zh-TW">
        <TryItJumpContext.Provider value={jump}>
          <Note kind="tip" title="動手試試">
            載入範例。
          </Note>
          <Note title="補充">其他說明。</Note>
        </TryItJumpContext.Provider>
      </I18nProvider>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['↑ 到上方操作']);
    await userEvent.setup().click(buttons[0]!);
    expect(jump).toHaveBeenCalledOnce();
  });

  it('shows no button outside a lesson page', () => {
    render(<Note kind="tip">Hint</Note>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

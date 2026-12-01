import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import LinuxClone from './Lesson';
import { strings } from './strings';

describe('linux-clone detail card', () => {
  it('says a rejected combination creates no child before describing a structure (M-threads-03)', () => {
    render(
      <I18nProvider locale="en">
        <MemoryRouter initialEntries={['/?preset=invalid-thread']}>
          <LinuxClone />
        </MemoryRouter>
      </I18nProvider>,
    );
    const box = screen
      .getAllByRole('button')
      .find((b) => b.closest('svg') && /TGID/i.test(b.getAttribute('aria-label') ?? ''))!;
    fireEvent.click(box);
    expect(screen.getByText(/Had it been allowed:/)).toBeInTheDocument();
    expect(screen.queryByText('Shared pointer')).toBeNull();
  });
  it('a shared TGID is tagged as the same TGID, not a shared pointer; zh calls it a thread (L-threads-09)', () => {
    render(
      <I18nProvider locale="en">
        <MemoryRouter initialEntries={['/?preset=pthread']}>
          <LinuxClone />
        </MemoryRouter>
      </I18nProvider>,
    );
    const box = screen
      .getAllByRole('button')
      .find((b) => b.closest('svg') && /TGID/i.test(b.getAttribute('aria-label') ?? ''))!;
    fireEvent.click(box);
    expect(screen.getByText('Same TGID')).toBeInTheDocument();
    expect(screen.queryByText('Shared pointer')).toBeNull();
    expect(strings.en['kind.thread']).not.toMatch(/^Kernel thread/);
    expect(strings['zh-TW']['kind.thread']).not.toMatch(/^核心執行緒/);
    expect(JSON.stringify(strings['zh-TW'])).not.toContain('父行程');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ScenarioLinks } from './ScenarioLinks';

function mount(ids: string[], layout: 'inline' | 'list', locale: 'en' | 'zh-TW' = 'en') {
  return render(
    <I18nProvider locale={locale}>
      <MemoryRouter>
        <ScenarioLinks lessonIds={ids} layout={layout} />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe('ScenarioLinks', () => {
  it('links a lesson to the first step that cites it in each scenario', async () => {
    mount(['vfs'], 'inline');
    const link = await screen.findByRole('link', { name: /^Read a file/ });
    expect(link.getAttribute('href')).toMatch(/^\/en\/system\?scenario=read-file&step=\d+$/);
    expect(screen.getByText(/^See it in System in Motion/)).toBeInTheDocument();
  });

  it('names the variant when the lesson only appears in a non-default one', async () => {
    mount(['swap-space'], 'list', 'zh-TW');
    const link = await screen.findByRole('link', {
      name: /^存取記憶體：Page fault（page 在交換空間），第 \d+ 步$/,
    });
    expect(link.getAttribute('href')).toContain('variant=fault');
    expect(screen.getByRole('heading', { name: '系統運作模擬中的情境（1）' })).toBeInTheDocument();
  });

  it('folds all but two links in the lesson header behind a toggle', async () => {
    mount(['process-states'], 'inline');
    await screen.findAllByRole('link');
    expect(screen.getAllByRole('link')).toHaveLength(2);
    const more = screen.getByRole('button', { name: /^\+\d+ more$/ });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(more);
    expect(screen.getAllByRole('link').length).toBeGreaterThan(2);
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('renders nothing for a lesson no scenario cites', async () => {
    const { container } = mount(['bankers-algorithm'], 'inline');
    await new Promise((r) => setTimeout(r, 50));
    expect(container).toBeEmptyDOMElement();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { GLOSSARY, glossaryZhSortKey } from '@/i18n/glossary';
import { GlossaryPage } from './GlossaryPage';

function mount(locale: 'en' | 'zh-TW') {
  const router = createMemoryRouter([{ path: '/:lang/glossary', element: <GlossaryPage /> }], {
    initialEntries: [`/${locale}/glossary`],
  });
  render(
    <I18nProvider locale={locale}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return router;
}

describe('GlossaryPage', () => {
  it('lists terms in both languages with links to lessons and filters by search', async () => {
    const user = userEvent.setup();
    mount('en');
    expect(screen.getByRole('heading', { name: 'Glossary' })).toBeInTheDocument();
    // The lesson index loads lazily; at least one "Used in" link must appear.
    await waitFor(() => expect(screen.getAllByText('Used in:').length).toBeGreaterThan(0));
    await user.type(screen.getByRole('searchbox'), '行程');
    expect(screen.getByText('process')).toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'zzzzqqq');
    expect(screen.getByText('No terms match your search.')).toBeInTheDocument();
  });

  it('keeps every keystroke typed without pauses and writes the text to the URL afterwards', async () => {
    const user = userEvent.setup({ delay: null });
    const router = mount('en');
    const box = screen.getByRole('searchbox');
    await user.type(box, 'thrashing');
    expect(box).toHaveValue('thrashing');
    await waitFor(() => expect(router.state.location.search).toBe('?q=thrashing'));
    expect(box).toHaveValue('thrashing');
  });

  describe('terms kept in English in zh-TW', () => {
    afterEach(() => {
      delete GLOSSARY['test-english-term'];
    });

    it('shows the Chinese gloss, finds the term by it and sorts it by it', async () => {
      GLOSSARY['test-english-term'] = {
        en: 'zz test term',
        'zh-TW': 'zz test term',
        zhGloss: '測試詞',
        definition: { en: 'A test definition sentence.', 'zh-TW': '測試定義。' },
      };
      const user = userEvent.setup();
      mount('zh-TW');
      await user.type(screen.getByRole('searchbox'), '測試詞');
      expect(screen.getByText('zz test term（測試詞）')).toBeInTheDocument();
    });

    it('sorts by the Chinese reading, skipping an English expansion in the gloss', () => {
      expect(
        glossaryZhSortKey({
          en: 'interrupt service routine',
          'zh-TW': 'ISR',
          zhGloss: 'interrupt service routine，中斷處理常式',
        }),
      ).toBe('中斷處理常式');
      expect(glossaryZhSortKey({ en: 'deadlock', 'zh-TW': '死結' })).toBe('死結');
    });
  });
});

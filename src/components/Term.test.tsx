import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { GLOSSARY } from '@/i18n/glossary';
import { Term } from './Term';

describe('Term', () => {
  it('appends English in parentheses on first occurrence in zh-TW without double parentheses', () => {
    render(
      <I18nProvider locale="zh-TW">
        <Term id="burst-time" first />
      </I18nProvider>,
    );
    expect(screen.getByText('burst time（CPU 爆發時間）')).toBeInTheDocument();
  });

  it('Fix6: `also` joins an abbreviation into the same parentheses, in zh-TW only', () => {
    const { unmount } = render(
      <I18nProvider locale="zh-TW">
        <Term id="dma" first also="DMA" />
      </I18nProvider>,
    );
    expect(screen.getByText('直接記憶體存取（direct memory access，DMA）')).toBeInTheDocument();
    unmount();
    render(
      <I18nProvider locale="en">
        <Term id="dma" first also="DMA" />
      </I18nProvider>,
    );
    expect(screen.getByText(GLOSSARY.dma!.en)).toBeInTheDocument();
  });

  it('supports capitalization in English via cap prop', () => {
    render(
      <I18nProvider locale="en">
        <Term id="interrupt" cap />
      </I18nProvider>,
    );
    expect(screen.getByText('Interrupt')).toBeInTheDocument();
  });

  it('shows the glossary definition as a hover hint and toggles a touch/keyboard tooltip', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="en">
        <Term id="interrupt" />
      </I18nProvider>,
    );
    const btn = screen.getByRole('button', { name: 'interrupt' });
    expect(btn.getAttribute('title')).toMatch(/\w{4,}/);
    expect(btn).toHaveAttribute('aria-expanded', 'false');

    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('Fix11: shifts a tooltip that would start left of the viewport back inside it', async () => {
    const user = userEvent.setup();
    const orig = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const left = this.getAttribute('role') === 'tooltip' ? -66 : 0;
      return {
        left,
        right: left + 256,
        width: 256,
        top: 0,
        bottom: 40,
        height: 40,
        x: left,
        y: 0,
        toJSON() {},
      } as DOMRect;
    };
    try {
      render(
        <I18nProvider locale="en">
          <Term id="interrupt" />
        </I18nProvider>,
      );
      await user.click(screen.getByRole('button', { name: 'interrupt' }));
      expect(screen.getByRole('tooltip').style.marginLeft).toBe('74px');
    } finally {
      HTMLElement.prototype.getBoundingClientRect = orig;
    }
  });

  describe('terms kept in English in zh-TW', () => {
    // A fixture entry, so the test does not depend on how the real glossary words a term.
    beforeEach(() => {
      GLOSSARY['test-english-term'] = {
        en: 'page fault',
        'zh-TW': 'page fault',
        zhGloss: '分頁錯誤',
        definition: { en: 'A test definition sentence.', 'zh-TW': '測試定義。' },
      };
    });
    afterEach(() => {
      delete GLOSSARY['test-english-term'];
    });

    it('appends the Chinese gloss instead of English on first occurrence', () => {
      render(
        <I18nProvider locale="zh-TW">
          <Term id="test-english-term" first />、<Term id="test-english-term" />
        </I18nProvider>,
      );
      expect(screen.getByRole('button', { name: 'page fault（分頁錯誤）' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'page fault' })).toBeInTheDocument();
    });

    it('capitalizes the English term in zh-TW with cap and shows the gloss in the tooltip', async () => {
      const user = userEvent.setup();
      render(
        <I18nProvider locale="zh-TW">
          <Term id="test-english-term" first cap />
        </I18nProvider>,
      );
      await user.click(screen.getByRole('button', { name: 'Page fault（分頁錯誤）' }));
      expect(screen.getByRole('tooltip')).toHaveTextContent('page fault · page fault（分頁錯誤）');
    });

    it('appends nothing when the English-kept term has no gloss', () => {
      GLOSSARY['test-english-term'] = { en: 'inode', 'zh-TW': 'inode' };
      render(
        <I18nProvider locale="zh-TW">
          <Term id="test-english-term" first />
        </I18nProvider>,
      );
      expect(screen.getByText('inode')).toBeInTheDocument();
    });

    it('leaves the English rendering alone', () => {
      render(
        <I18nProvider locale="en">
          <Term id="test-english-term" first />
        </I18nProvider>,
      );
      expect(screen.getByRole('button', { name: 'page fault' })).toBeInTheDocument();
    });
  });
});

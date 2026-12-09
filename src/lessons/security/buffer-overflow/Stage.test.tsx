import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { simulate } from './engine';
import { Stage } from './Stage';

afterEach(cleanup);

// Fix4 L-security-03: an overwritten row got both its own tone and the error classes, so the
// saved-frame-pointer row stayed amber and the others kept their surface background.
describe('buffer-overflow stage', () => {
  it('overwritten rows use the error colours only', () => {
    const state = simulate('crash').at(-1)!.state;
    const { container } = render(<Stage state={state} t={(k) => k} input="" />);
    const rows = [...container.querySelectorAll<HTMLElement>('[role="group"] > div')];
    const corrupt = rows.filter((r) => r.textContent?.includes('stack.corrupt'));
    expect(corrupt.length).toBe(3);
    for (const r of corrupt) {
      expect(r.className).toMatch(/border-err bg-err\/10/);
      expect(r.className).not.toMatch(/border-warn|bg-warn|bg-surface|border-border/);
    }
  });
});

// Fix16 L-U25-04: the input line uses the locale's colon (zh: full-width, no space)
describe('buffer-overflow input line', () => {
  it('reads 「輸入位元組（27）：…」 in zh-TW', () => {
    const state = simulate('hijack').at(-1)!.state;
    const { container } = render(
      <I18nProvider locale="zh-TW">
        <Stage
          state={state}
          t={(k, p) => (k === 'input.label' ? `輸入位元組（${p?.n}）` : k)}
          input="AAA"
        />
      </I18nProvider>,
    );
    expect(container.textContent).toContain(`輸入位元組（${state.input.length}）：AAA`);
  });
});

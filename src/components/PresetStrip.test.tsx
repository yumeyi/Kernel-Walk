import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { PresetStrip } from './PresetStrip';

describe('PresetStrip', () => {
  it.each([
    ['en', 'Presets', 'Presets:'],
    ['zh-TW', '範例', '範例：'],
  ] as const)('ends the label with the %s colon', (locale, label, shown) => {
    render(
      <I18nProvider locale={locale}>
        <PresetStrip label={label} items={[{ id: 'a', label: 'A' }]} onSelect={() => {}} />
      </I18nProvider>,
    );
    expect(screen.getByText(shown)).toBeInTheDocument();
  });
});

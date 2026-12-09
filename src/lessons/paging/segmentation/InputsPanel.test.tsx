import { fireEvent, render as rtlRender, screen } from '@testing-library/react';
import { I18nProvider } from '@/i18n/I18nProvider';
import { describe, expect, it, vi } from 'vitest';
import { InputsPanel } from './InputsPanel';
import type { SegInput } from './engine';

const t = (key: string, p?: Record<string, string | number>) =>
  `${key}${p ? JSON.stringify(p) : ''}`;

// The components read site strings, so they need the i18n provider.
const render = (ui: React.ReactElement) =>
  rtlRender(ui, {
    wrapper: ({ children }) => <I18nProvider locale="en">{children}</I18nProvider>,
  });

describe('segmentation InputsPanel', () => {
  it('keeps the typed limit when the base moves, shows the effective limit, and restores it', () => {
    const raw: SegInput = { A: [{ base: 8000, limit: 1000 }], B: [], accesses: [] };
    const onChange = vi.fn();
    const { rerender } = render(<InputsPanel input={raw} onChange={onChange} t={t as never} />);
    // Raw value is still shown, with a hint about what actually fits.
    expect(screen.getByLabelText(/in\.limit.*"s":0/)).toHaveValue('1000');
    expect(screen.getByRole('status')).toHaveTextContent('in.clamped{"n":192}');
    // Lowering the base brings the full limit back without retyping it.
    fireEvent.change(screen.getByLabelText(/in\.base.*"s":0/), { target: { value: '100' } });
    const next = onChange.mock.calls.at(-1)![0] as SegInput;
    expect(next.A[0]).toEqual({ base: 100, limit: 1000 });
    rerender(<InputsPanel input={next} onChange={onChange} t={t as never} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

// Fix16 L-U14-04: the clamp note names the unit and says it is the limit in use
describe('segmentation clamp note', () => {
  it('reads as the limit used, in bytes, with a singular form', async () => {
    const { translate } = await import('@/i18n/locales');
    const { strings } = await import('./strings');
    expect(translate(strings.en, 'in.clamped', { n: 2 })).toBe(
      'limit used: 2 bytes (only 2 bytes fit before the end of memory)',
    );
    expect(translate(strings.en, 'in.clamped', { n: 1 })).toContain('1 byte fits');
    expect(translate(strings['zh-TW'], 'in.clamped', { n: 2 })).toBe(
      '實際界限：2 位元組（到記憶體結尾只剩 2 位元組）',
    );
  });
});

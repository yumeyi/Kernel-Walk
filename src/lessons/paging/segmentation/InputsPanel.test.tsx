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

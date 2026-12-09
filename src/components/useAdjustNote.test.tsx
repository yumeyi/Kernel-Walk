import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { itemCount, useAdjustNote } from './useAdjustNote';

let api: ReturnType<typeof useAdjustNote>;
function Probe({ current }: { current: string }) {
  api = useAdjustNote(current);
  return <div>{api.note}</div>;
}
const mount = (current: string) =>
  render(
    <I18nProvider locale="en">
      <Probe current={current} />
    </I18nProvider>,
  );

describe('useAdjustNote', () => {
  it('counts items', () => {
    expect(itemCount('1, 2 ,, 3', /[\s,;]+/)).toBe(3);
    expect(itemCount('A R 20, B W 3', /[,;\n]+/)).toBe(2);
  });

  it('shows a note only when the kept value differs from what was typed', () => {
    const { rerender } = mount('1 2');
    act(() => api.check(false, '1 2', '1, 2'));
    expect(screen.queryByRole('status')).toBeNull();
    act(() => api.check(false, '1 2000000', '1 1048575'));
    rerender(
      <I18nProvider locale="en">
        <Probe current="1, 1048575" />
      </I18nProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('adjusted');
    // another change (a preset) hides it again
    rerender(
      <I18nProvider locale="en">
        <Probe current="7 8" />
      </I18nProvider>,
    );
    expect(screen.queryByRole('status')).toBeNull();
  });

  // Fix16 L-U16-05: the Apply button's mousedown blurs the field first, which applies (and
  // normalizes) the text; the click then applies that normalized text again and hid the note.
  it('keeps the note when the normalized text is applied again', () => {
    mount('1, 1048575');
    act(() => api.check(false, '1 2000000', '1 1048575'));
    act(() => api.check(false, '1, 1048575', '1, 1048575'));
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => api.check(true, '5', '5'));
    act(() => api.check(false, '5', '5'));
    // a different value is a new edit
    act(() => api.check(false, '7', '7'));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('reports dropped items', () => {
    mount('5');
    act(() => api.check(true, '5', '5'));
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});

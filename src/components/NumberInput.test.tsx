import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NumberInput } from './NumberInput';

describe('NumberInput', () => {
  it('allows clearing and typing freely, committing clamped value on blur', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Parent() {
      const [v, setV] = useState(5);
      return (
        <NumberInput
          aria-label="Burst"
          value={v}
          min={1}
          max={30}
          onChange={(n) => {
            onChange(n);
            setV(n);
          }}
        />
      );
    }
    render(<Parent />);
    const input = screen.getByRole('textbox', { name: 'Burst' });

    await user.clear(input);
    expect(input).toHaveValue('');
    await user.type(input, '99');
    await user.tab();

    expect(onChange).toHaveBeenLastCalledWith(30);
    expect(input).toHaveValue('30');
  });

  it('shows the kept value again when the parent refuses an edit', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberInput aria-label="PID" value={2} min={1} max={9} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'PID' });
    await user.clear(input);
    await user.type(input, '1');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(input).toHaveValue('2');
  });

  it('does not apply a fraction live in an integer field', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberInput aria-label="N" value={4} min={1} max={9} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'N' });
    await user.clear(input);
    await user.type(input, '5.4');
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });
  it('does not report a change when focus only passes through or the same value is retyped', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberInput aria-label="Capacity" value={3} min={1} max={9} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Capacity' });
    await user.click(input);
    await user.tab();
    await user.clear(input);
    await user.type(input, '3{Enter}');
    expect(onChange).not.toHaveBeenCalled();
    expect(input).toHaveValue('3');
  });

  it('accepts full-width digits and minus signs typed on a CJK keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Parent() {
      const [v, setV] = useState(0);
      return (
        <NumberInput
          aria-label="Offset"
          value={v}
          min={-9}
          max={9}
          onChange={(n) => {
            onChange(n);
            setV(n);
          }}
        />
      );
    }
    render(<Parent />);
    const input = screen.getByRole('textbox', { name: 'Offset' });
    await user.clear(input);
    await user.type(input, '－５');
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(-5);
    expect(input).toHaveValue('-5');
  });
});

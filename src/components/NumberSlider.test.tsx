import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NumberSlider } from './NumberSlider';

describe('NumberSlider', () => {
  it('snaps out-of-range text back to clamped value even when value prop does not change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <NumberSlider label="Memory access" value={10} min={10} max={1000} onChange={onChange} />,
    );
    const textbox = screen.getByRole('textbox', { name: 'Memory access' });

    await user.clear(textbox);
    await user.type(textbox, '5');
    await user.tab();

    // 5 clamps back to the value already in use: not an edit, but the box shows the kept value.
    expect(onChange).not.toHaveBeenCalled();
    expect(textbox).toHaveValue('10');
  });

  it('does not report a change when focus only passes through the number box', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberSlider label="Cores" value={4} min={1} max={64} integer onChange={onChange} />);
    await user.click(screen.getByRole('textbox', { name: 'Cores' }));
    await user.tab();
    await user.click(screen.getByRole('textbox', { name: 'Cores' }));
    await user.keyboard('{Enter}');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts full-width digits typed on a CJK keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <NumberSlider label="Rate" value={1} min={0} max={100} step={0.5} onChange={onChange} />,
    );
    const textbox = screen.getByRole('textbox', { name: 'Rate' });
    await user.clear(textbox);
    await user.type(textbox, '１２．５');
    await user.tab();
    expect(onChange).toHaveBeenCalledWith(12.5);
  });

  it('moves a log + integer slider by at least one whole number per arrow step', () => {
    function Parent({ start, onSeen }: { start: number; onSeen: (v: number) => void }) {
      const [v, setV] = useState(start);
      return (
        <NumberSlider
          label="Cores"
          value={v}
          min={1}
          max={1024}
          log
          integer
          onChange={(x) => {
            onSeen(x);
            setV(x);
          }}
        />
      );
    }
    for (const dir of [1, -1]) {
      const seen: number[] = [];
      const { unmount } = render(
        <Parent start={dir > 0 ? 1 : 1024} onSeen={(x) => seen.push(x)} />,
      );
      const slider = screen.getByRole('slider', { name: 'Cores' }) as HTMLInputElement;
      // Every step must leave the current value, so the whole range is crossed in < 1024 steps.
      let value = dir > 0 ? 1 : 1024;
      for (let i = 0; i < 1100 && value !== (dir > 0 ? 1024 : 1); i++) {
        fireEvent.change(slider, { target: { value: String(Number(slider.value) + dir) } });
        const next = seen.at(-1)!;
        expect(Math.sign(next - value)).toBe(dir);
        value = next;
      }
      expect(value).toBe(dir > 0 ? 1024 : 1);
      unmount();
    }
  });

  // Fix16 M-U19-02: a lesson that keeps 0.1 steps below 10 and whole numbers above.
  it('moves a log slider with a quantize rule on every arrow step, and rounds typed values', async () => {
    const quantize = (v: number) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
    const seen: number[] = [];
    function Parent() {
      const [v, setV] = useState(4);
      return (
        <NumberSlider
          label="Chunk"
          value={v}
          min={0.5}
          max={1024}
          log
          quantize={quantize}
          onChange={(x) => {
            seen.push(x);
            setV(x);
          }}
        />
      );
    }
    render(<Parent />);
    const slider = screen.getByRole('slider', { name: 'Chunk' }) as HTMLInputElement;
    let value = 4;
    for (let i = 0; i < 5; i++) {
      fireEvent.change(slider, { target: { value: String(Number(slider.value) + 1) } });
      const next = seen.at(-1)!;
      expect(next).toBeGreaterThan(value);
      expect(next).toBe(quantize(next));
      value = next;
    }
    const box = screen.getByRole('textbox', { name: 'Chunk' });
    await userEvent.clear(box);
    await userEvent.type(box, '2.34{Enter}');
    expect(seen.at(-1)).toBe(2.3);
  });

  it('handles log scale safely even with a zero lower bound', () => {
    render(<NumberSlider label="Rate" value={10} min={0} max={100} log onChange={() => {}} />);
    const slider = screen.getByRole('slider', { name: 'Rate' });
    expect(Number.isNaN(Number((slider as HTMLInputElement).value))).toBe(false);
  });

  it('shows the value the parent kept when it rounds a typed fraction back to the same value', async () => {
    const user = userEvent.setup();
    function Parent() {
      const [v, setV] = useState(2);
      return (
        <NumberSlider
          label="Quantum"
          value={v}
          min={1}
          max={6}
          onChange={(x) => setV(Math.round(x))}
        />
      );
    }
    render(<Parent />);
    const textbox = screen.getByRole('textbox', { name: 'Quantum' });
    await user.clear(textbox);
    await user.type(textbox, '2.3');
    await user.tab();
    expect(textbox).toHaveValue('2');
  });
});

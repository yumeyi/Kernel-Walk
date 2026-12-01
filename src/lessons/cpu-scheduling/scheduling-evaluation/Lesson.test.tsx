import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import { computeDeterministic } from './engine';
import Lesson from './Lesson';
import { PRESETS } from './presets';

const setBox = (label: string, v: string) => {
  const box = screen.getByLabelText(label, { selector: 'input[inputmode="decimal"]' });
  act(() => {
    fireEvent.change(box, { target: { value: v } });
    fireEvent.blur(box);
  });
};

describe('scheduling-evaluation view', () => {
  it("Little's law shows the substituted values and a result that matches them", () => {
    const { container } = renderLesson(Lesson, { search: '?preset=little' });
    setBox('Arrival rate (λ, proc/s)', '0.5');
    setBox('Measured avg wait (W, s; Little’s law only)', '0.15');
    const text = container.textContent ?? '';
    expect(text).toContain('0.5 × 0.15');
    // 0.5 × 0.15 = 0.075 (two decimals would show 0.08).
    expect(text).toContain('0.075');
  });

  it('shows each policy’s average turnaround next to its average wait (S-cpu-scheduling-11)', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=convoy-deterministic' });
    const text = container.textContent ?? '';
    const res = computeDeterministic(
      PRESETS.find((p) => p.id === 'convoy-deterministic')!.deterministic,
    );
    for (const alg of ['fcfs', 'sjf', 'rr'] as const) {
      expect(text).toContain(
        `Avg turnaround: ${res[alg].avgTurnaround.toLocaleString('en', { maximumFractionDigits: 2 })}`,
      );
    }
  });
});

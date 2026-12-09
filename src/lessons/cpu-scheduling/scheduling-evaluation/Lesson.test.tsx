import { act, cleanup, fireEvent, screen } from '@testing-library/react';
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

describe('Fix16 scheduling-evaluation', () => {
  it.each(['deterministic', 'convoy-deterministic'])(
    'M-U08-06: editing %s keeps its mode in the URL, and a reload shows that mode',
    (id) => {
      const a = renderLesson(Lesson, { search: `?preset=${id}` });
      act(() => {
        fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
      });
      const p1 = screen.getAllByLabelText('P1').find((x) => x.tagName === 'INPUT')!;
      act(() => {
        fireEvent.change(p1, { target: { value: '10' } });
        fireEvent.blur(p1);
      });
      const url = a.router.state.location.search;
      expect(url).not.toContain('preset=');
      expect(url).toContain('mode=deterministic');
      cleanup();
      renderLesson(Lesson, { search: url });
      expect(screen.getByRole('button', { name: 'Deterministic modeling' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(
        screen.queryAllByRole('button', { pressed: true }).map((b) => b.textContent),
      ).not.toContain(PRESETS.find((p) => p.id === id)!.label.en);
    },
  );

  it('L-U08-07: each Remove button names its process', () => {
    renderLesson(Lesson, { search: '?preset=deterministic' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    expect(screen.getByRole('button', { name: 'Remove P3' })).toBeTruthy();
  });

  it('L-U08-08, L-U08-09: an overloaded server is ≥ 100% busy; the λ label keeps its digits', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=little' });
    setBox('Service rate (μ, proc/s)', '0.5');
    expect(container.textContent).toContain('≥ 100%');
    expect(container.textContent).not.toMatch(/1,200%/);
    cleanup();
    const b = renderLesson(Lesson, { search: '?preset=mm1-knee' });
    setBox('Arrival rate (λ, proc/s)', '6.25');
    expect(b.container.textContent).toContain('λ = 6.25');
  });
});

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

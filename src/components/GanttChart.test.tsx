import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { GanttChart } from './GanttChart';

describe('GanttChart', () => {
  it('invokes onSeek when clicking or pressing Enter on a segment', async () => {
    const user = userEvent.setup();
    const onSeek = vi.fn();
    render(
      <GanttChart
        title="Gantt"
        csLabel="switch"
        idleLabel="idle"
        labelOf={(i) => `P${i + 1}`}
        total={6}
        onSeek={onSeek}
        segments={[
          { kind: 'run', proc: 0, start: 0, end: 2 },
          { kind: 'run', proc: 1, start: 2, end: 6 },
        ]}
      />,
    );
    const seg = screen.getByRole('button', { name: 'P2 2–6' });
    await user.click(seg);
    expect(onSeek).toHaveBeenCalledWith(2);

    seg.focus();
    await user.keyboard('{Enter}');
    expect(onSeek).toHaveBeenCalledTimes(2);
  });

  it('marks the "now" cell with data-current for useScrollIntoView', () => {
    const { container } = render(
      <GanttChart
        title="Gantt"
        csLabel="switch"
        idleLabel="idle"
        labelOf={(i) => `P${i + 1}`}
        total={6}
        current={3}
        segments={[{ kind: 'run', proc: 0, start: 0, end: 6 }]}
      />,
    );
    const now = container.querySelectorAll('[data-current]');
    expect(now).toHaveLength(1);
    expect(now[0]!.getAttribute('x')).toBe(String(8 + 3 * 28));
  });

  it('suppresses colliding tick labels on dense 3-digit timelines while keeping endpoints', () => {
    const segments = Array.from({ length: 120 }, (_, i) => ({
      kind: 'run' as const,
      proc: i % 2,
      start: i,
      end: i + 1,
    }));
    const { container } = render(
      <GanttChart
        title="Dense"
        csLabel="switch"
        idleLabel="idle"
        labelOf={(i) => `P${i + 1}`}
        total={120}
        segments={segments}
      />,
    );
    const texts = [...container.querySelectorAll('text')]
      .map((el) => el.textContent)
      .filter((t) => /^\d+$/.test(t ?? ''));
    expect(texts[0]).toBe('0');
    expect(texts.at(-1)).toBe('120');
    expect(texts.length).toBeLessThan(121);
  });

  it('describes the chart with the locale colon and list separator', () => {
    const segments = [
      { kind: 'run' as const, proc: 0, start: 0, end: 2 },
      { kind: 'idle' as const, proc: null, start: 2, end: 3 },
    ];
    const props = { csLabel: 'cs', labelOf: (i: number) => `P${i + 1}`, total: 3, segments };
    const { rerender } = render(<GanttChart title="Gantt" idleLabel="idle" {...props} />);
    expect(screen.getByRole('img', { name: 'Gantt: P1 0–2, idle 2–3' })).toBeInTheDocument();
    rerender(
      <I18nProvider locale="zh-TW">
        <GanttChart title="甘特圖" idleLabel="閒置" {...props} />
      </I18nProvider>,
    );
    expect(screen.getByRole('img', { name: '甘特圖：P1 0–2、閒置 2–3' })).toBeInTheDocument();
  });
});

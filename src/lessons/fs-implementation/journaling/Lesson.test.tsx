import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('journaling crash input', () => {
  it('"no crash" stays "no crash" after switching to the journal (Fix4 L-fs-implementation-32)', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=none-garbage' });
    const box = screen.getByRole('textbox', { name: strings.en['in.crash'] });
    act(() => {
      fireEvent.change(box, { target: { value: '3' } });
      fireEvent.blur(box);
    });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: strings.en['mode.journal'] }));
    });
    stepTo(container, stepCount(container) - 1);
    expect(document.body.textContent).toContain(strings.en['end.complete']);
    expect(screen.getByRole('textbox', { name: strings.en['in.crash'] })).toHaveValue('9');
  });

  // Fix16 L-U23-04: a real crash point clamped by a shorter mode used to become "no crash".
  const box = () => screen.getByRole('textbox', { name: strings.en['in.crash'] });
  const mode = (m: 'none' | 'journal' | 'ordered' | 'writeback') =>
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: strings.en[`mode.${m}`] }));
    });
  const pick = (v: string) =>
    act(() => {
      fireEvent.change(box(), { target: { value: v } });
      fireEvent.blur(box());
    });
  const ending = (container: HTMLElement) => {
    stepTo(container, stepCount(container) - 1);
    return document.body.textContent?.includes(strings.en['end.complete']);
  };

  it.each([
    ['ordered', '8'],
    ['writeback', '8'],
    ['none', '5'],
  ] as const)('a crash point survives Full journal → %s → Full journal (%s)', (other, at) => {
    const { container } = renderLesson(Lesson, { search: '?preset=journal-late' });
    pick(at);
    mode(other);
    expect(ending(container)).toBe(false);
    mode('journal');
    expect(box()).toHaveValue(at);
    expect(ending(container)).toBe(false);
  });

  it('"no crash" stays "no crash" through every mode', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=journal-late' });
    pick('9');
    for (const m of ['none', 'ordered', 'writeback', 'journal'] as const) {
      mode(m);
      expect(ending(container), m).toBe(true);
    }
  });
});

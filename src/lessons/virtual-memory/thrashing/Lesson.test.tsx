import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { choose, renderLesson, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';
import { strings } from './strings';

afterEach(cleanup);

const button = (id: string) => {
  const label = PRESETS.find((p) => p.id === id)!.label.en;
  return screen.getAllByRole('button').find((b) => b.textContent === label)!;
};

describe('thrashing view', () => {
  it('?mode=pff without a preset presses the PFF preset that is loaded, not the curve', () => {
    renderLesson(Lesson, { search: '?mode=pff' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    expect(button('curve')).toHaveAttribute('aria-pressed', 'false');
    expect(button('pff')).toHaveAttribute('aria-pressed', 'true');
  });
  it('coming back to PFF from the curve starts at step 1 again', () => {
    const { container } = renderLesson(Lesson, { search: '?mode=pff' });
    stepTo(container, 10);
    const scrub = () =>
      container.querySelector<HTMLInputElement>('input[aria-label="Step position"]');
    expect(scrub()!.value).toBe('10');
    choose(container, strings.en['mode.label'], strings.en['mode.curve']);
    choose(container, strings.en['mode.label'], strings.en['mode.pff']);
    expect(scrub()!.value).toBe('0');
  });
});

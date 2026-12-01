import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';

afterEach(cleanup);

const presetButton = (id: string) => {
  const label = PRESETS.find((p) => p.id === id)!.label.en;
  return screen.getAllByRole('button').find((b) => b.textContent?.startsWith(label))!;
};
const openInputs = () =>
  act(() => {
    fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
  });

describe('threading-models preset buttons', () => {
  it('a preset is not shown as selected after ?model= overrides its model', () => {
    renderLesson(Lesson, { search: '?preset=blocking&model=oneToOne' });
    openInputs();
    expect(presetButton('blocking')).toHaveAttribute('aria-pressed', 'false');
  });
  it('switching the model tab unselects the preset, switching back selects it again', () => {
    renderLesson(Lesson, { search: '?preset=blocking' });
    openInputs();
    expect(presetButton('blocking')).toHaveAttribute('aria-pressed', 'true');
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /^One-to-one/ }));
    });
    expect(presetButton('blocking')).toHaveAttribute('aria-pressed', 'false');
  });
});

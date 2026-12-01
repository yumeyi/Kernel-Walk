import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { choose, renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';

afterEach(cleanup);

describe('segmentation inputs after a preset switch', () => {
  it('growing a table brings back no segment from the previous preset', () => {
    renderLesson(Lesson, { search: '?preset=classic' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const classicA1 = PRESETS.find((p) => p.id === 'classic')!.input.A[1]!;
    choose(document.body, 'Example', PRESETS.find((p) => p.id === 'boundary')!.label.en);
    const len = screen.getByLabelText(/^Segments of process A/);
    act(() => {
      fireEvent.change(len, { target: { value: '2' } });
      fireEvent.blur(len);
    });
    expect(screen.getByLabelText('A segment 1 base')).not.toHaveValue(String(classicA1.base));
  });
});

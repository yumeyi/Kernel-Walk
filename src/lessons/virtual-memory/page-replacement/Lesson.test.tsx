import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';
import { strings } from './strings';

afterEach(cleanup);

describe('reference-string notice', () => {
  it('reloading the preset drops the ignored-token notice', () => {
    const p = PRESETS[1]!;
    renderLesson(Lesson, { search: `?preset=${p.id}` });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const box = screen.getByLabelText(/^Reference string/);
    act(() => {
      fireEvent.change(box, { target: { value: `${(box as HTMLInputElement).value} zz` } });
      fireEvent.blur(box);
    });
    expect(document.body.textContent).toContain('zz');
    act(() => {
      fireEvent.click(screen.getAllByRole('button', { name: p.label.en })[0]!);
    });
    expect(document.body.textContent).not.toContain('zz');
  });
});

describe('aging view', () => {
  // M-virtual-memory-01: the tick was invisible and the compared value was not on the table
  it('narrates the timer tick and shows the Compared column', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=mixed&algo=arb' });
    expect(container.textContent).toContain(strings.en['detail.compare']);
    stepTo(container, 4); // the 4th reference comes right after the first tick
    expect(container.textContent).toContain(strings.en['tick.note']);
    stepTo(container, 3);
    expect(container.textContent).not.toContain(strings.en['tick.note']);
  });
});

import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';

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
  it('more references than the limit shows that only the first ones are used', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const box = screen.getByLabelText(/^Reference string/);
    act(() => {
      fireEvent.change(box, {
        target: { value: Array.from({ length: 60 }, (_, i) => i).join(' ') },
      });
      fireEvent.blur(box);
    });
    expect(document.body.textContent).toContain('Only the first 50 references are used.');
  });
});

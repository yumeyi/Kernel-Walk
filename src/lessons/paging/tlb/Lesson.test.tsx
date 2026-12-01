import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { LIMITS } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

afterEach(cleanup);

describe('tlb inputs', () => {
  it('loading another preset with the same refs drops the ignored-token notice', () => {
    renderLesson(Lesson, { search: '?preset=switch' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const box = screen.getByLabelText(/^Reference string/);
    act(() => {
      fireEvent.change(box, { target: { value: `${(box as HTMLInputElement).value} Z9` } });
      fireEvent.blur(box);
    });
    expect(document.body.textContent).toContain('Z9');
    const asid = PRESETS.find((p) => p.id === 'asid')!;
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: asid.label.en }));
    });
    expect(document.body.textContent).not.toContain('Z9');
  });

  // L-paging-01: more than 60 references were cut silently
  it('says so when a typed reference string is cut to the limit', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const box = screen.getByLabelText(/^Reference string/);
    act(() => {
      fireEvent.change(box, {
        target: { value: Array.from({ length: 65 }, () => 'A1').join(' ') },
      });
      fireEvent.blur(box);
    });
    expect(
      screen.getByText(strings.en['in.truncated'].replace('{max}', String(LIMITS.maxRefs))),
    ).toBeInTheDocument();
  });
});

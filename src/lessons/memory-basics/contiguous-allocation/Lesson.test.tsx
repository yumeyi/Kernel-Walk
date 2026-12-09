import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { choose, renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';
import { strings } from './strings';

afterEach(cleanup);

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.label.en;

describe('contiguous-allocation controls', () => {
  it('choosing the compared policy as the main one clears ?vs=', () => {
    const { router } = renderLesson(Lesson, { search: '?vs=best' });
    expect(router.state.location.search).toContain('vs=best');
    choose(document.body, strings.en['policy.label'], strings.en['policy.best']);
    expect(router.state.location.search).not.toContain('vs=');
  });
  it('a request size too big for a smaller preset does not come back when switching back', () => {
    renderLesson(Lesson, { search: '?preset=five-holes' });
    const box = () => screen.getByLabelText(strings.en['ctl.size']);
    act(() => {
      fireEvent.change(box(), { target: { value: '500' } });
      fireEvent.blur(box());
    });
    expect(box()).toHaveValue('500');
    choose(document.body, /./, preset('fragmentation'));
    const small = Number((box() as HTMLInputElement).value);
    expect(small).toBeLessThan(500);
    choose(document.body, /./, preset('five-holes'));
    expect(box()).toHaveValue(String(small));
  });

  // M-memory-basics-01: next fit's Predict question did not say where the search starts
  it('the next-fit Predict question names the address the search starts from', () => {
    renderLesson(Lesson, { search: '?preset=five-holes&policy=next' });
    act(() => {
      fireEvent.click(screen.getByRole('checkbox', { name: 'Predict before each decision' }));
    });
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    });
    expect(screen.getByText(/contains or follows address 0\?/)).toBeInTheDocument();
  });

  // S-memory-basics-02: after fragmentation the button offered "Allocate P1", a name already freed
  it('the next allocation does not reuse a freed process name', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=fragmentation' });
    stepTo(container, stepCount(container) - 1);
    // P1 and P3 were freed; P5's request failed, so P5 may try again
    expect(screen.getByRole('button', { name: 'Allocate P5' })).toBeInTheDocument();
    stepTo(container, 5); // P1 freed, P3 still allocated
    expect(screen.getByRole('button', { name: 'Allocate P5' })).toBeInTheDocument();
  });
});

// Fix16 S-U13-01: a compaction that moved nothing gets no timeline marker
describe('contiguous-allocation markers', () => {
  it('no Compact marker for no-op compactions', () => {
    renderLesson(Lesson, { search: '?preset=blank' });
    for (let i = 0; i < 3; i++)
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: strings.en['ctl.compact'] }));
      });
    const titles = [...document.querySelectorAll('[title]')].map((e) => e.getAttribute('title'));
    expect(titles).not.toContain(strings.en['ctl.compact']);
  });
});

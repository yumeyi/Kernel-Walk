import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

// S-synchronization-01: a counterexample loaded at step 1 without saying so
describe('software-mutual-exclusion counterexample', () => {
  it('is announced as a replay', () => {
    renderLesson(Lesson, { search: '?algo=turn' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: strings.en['panel.verify'] }));
    });
    act(() => {
      fireEvent.click(screen.getAllByRole('button', { name: strings.en['verify.show'] })[0]!);
    });
    expect(screen.getByText(/^Loaded a run of \d+ actions\./)).toBeInTheDocument();
  });
});

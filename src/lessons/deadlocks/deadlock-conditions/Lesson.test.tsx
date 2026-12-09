import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('deadlock-conditions', () => {
  // Fix16 L-U12-10: the loaded schedule opened at step 1 with no notice and no "Jump to the end".
  it('a deadlocking schedule from the verifier gets the replay notice', () => {
    const { container } = renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: strings.en['panel.verify'] }));
    });
    act(() => {
      fireEvent.click(screen.getAllByRole('button', { name: strings.en['verify.show'] })[0]!);
    });
    expect(container.textContent).toMatch(/Loaded a run of \d+ actions/);
  });

  // Fix16 S-U12-15: a thread that can step but has not been picked is runnable, not running.
  it('calls a thread that can step runnable', () => {
    const { container } = renderLesson(Lesson);
    expect(strings.en['thread.state.run']).toBe('runnable');
    expect(container.textContent).not.toContain('running');
  });
});

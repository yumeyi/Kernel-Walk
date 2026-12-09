import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';

afterEach(cleanup);

describe('implicit-threading preset buttons', () => {
  it('a preset opened with a different ?mode= is not shown as selected', () => {
    renderLesson(Lesson, { search: '?preset=pool-steady&mode=forkJoin' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    const label = PRESETS.find((p) => p.id === 'pool-steady')!.label.en;
    const b = screen.getAllByRole('button').find((x) => x.textContent?.startsWith(label))!;
    expect(b).toHaveAttribute('aria-pressed', 'false');
  });

  it('Fix16 M-U05-05, S-U05-02: every preset survives a switch to every mode and back', () => {
    const modeNames = ['Thread pool', 'Thread per request', 'OpenMP parallel for', 'Fork-join'];
    for (const p of PRESETS) {
      const { container } = renderLesson(Lesson, { search: `?preset=${p.id}` });
      const stage = () => container.querySelector('.wb-stage')?.textContent;
      const g = () => screen.getByRole('group', { name: 'Technique' });
      const before = stage();
      const own = within(g())
        .getAllByRole('button')
        .find((b) => b.getAttribute('aria-pressed') === 'true')!.textContent!;
      for (const name of modeNames) {
        fireEvent.click(within(g()).getByRole('button', { name }));
        fireEvent.click(within(g()).getByRole('button', { name: own }));
        expect(stage(), `${p.id} via ${name}`).toBe(before);
      }
      cleanup();
    }
  });

  it('Fix16 M-U05-04: thread per request shows no queue', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=per-request' });
    expect(container.textContent).not.toContain('Waiting for a worker');
    expect(container.textContent).toContain('requests started so far');
  });

  it('the utilization card says what it divides by (S-threads-03)', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=per-request' });
    expect(container.textContent).toContain('a thread counts as idle before it is created');
    cleanup();
    const pool = renderLesson(Lesson, { search: '?preset=pool-steady' });
    expect(pool.container.textContent).toMatch(/busy ticks ÷ \(\d+ workers? × elapsed time\)/);
  });
});

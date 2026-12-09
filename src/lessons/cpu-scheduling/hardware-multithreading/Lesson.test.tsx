import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('hardware-multithreading inputs and compare', () => {
  it('Fix16 L-U07-03: the − Op / + Op buttons name their thread', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    for (const name of [
      'Remove the last op of H0',
      'Add an op to H0',
      'Remove the last op of H1',
      'Add an op to H1',
    ])
      expect(screen.getAllByRole('button', { name })).toHaveLength(1);
  });

  it('Fix16 L-U07-02: the compare table gives IPC with two decimals, like the metric', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=coarse-flush' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: /Compare/ }));
    });
    const cells = [...container.querySelectorAll('td.font-mono')].map((c) => c.textContent);
    const ipc = cells.filter((x) => /^\d+\.\d+$/.test(x ?? ''));
    expect(ipc.length).toBeGreaterThanOrEqual(4);
    for (const x of ipc) expect(x).toMatch(/^\d+\.\d\d$/);
  });
});

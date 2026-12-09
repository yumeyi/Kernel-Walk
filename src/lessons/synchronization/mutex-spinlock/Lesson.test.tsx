import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('mutex-spinlock panels', () => {
  // L-synchronization-08: the panel with the sliders was titled “Presets”
  it('calls the panel with the sliders and checkbox Inputs, like the other calculators', () => {
    const { container } = renderLesson(Lesson);
    const titles = [...container.querySelectorAll('aside p.label')].map((p) => p.textContent);
    expect(titles).toEqual(['Inputs']);
  });
});

// Fix16 L-U09-06
describe('mutex-spinlock with the holder preempted', () => {
  it('names 2c the spin-then-block threshold, not a break-even wait', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=preempted' });
    const labels = [...container.querySelectorAll('dt')].map((d) => d.textContent);
    expect(labels).toContain('Spin-then-block threshold (2c)');
    expect(labels).not.toContain('Break-even wait');
    expect(container.textContent).toContain('No break-even: spinning always costs more');
  });
  it('keeps the break-even label while the holder runs', () => {
    const { container } = renderLesson(Lesson);
    const labels = [...container.querySelectorAll('dt')].map((d) => d.textContent);
    expect(labels).toContain('Break-even wait');
  });
});

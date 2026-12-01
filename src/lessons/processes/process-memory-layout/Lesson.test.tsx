import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import { ADDR, KERNEL_ADDR, simulate } from './engine';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('process-memory-layout heap', () => {
  it('shows the heap up to the program break once malloc() has moved it', () => {
    const { container } = renderLesson(Lesson);
    const k = simulate().findIndex((s) => s.narration.key === 'step.malloc');
    expect(k).toBeGreaterThan(0);
    expect(stepCount(container)).toBeGreaterThan(k);
    const heap = () => screen.getByRole('region', { name: strings.en['region.heap'] });
    stepTo(container, k - 1);
    expect(heap().textContent).not.toContain('brk');
    stepTo(container, k);
    expect(heap().textContent).toContain(`${ADDR.heap} – ${simulate()[k]!.state.heapTop} (brk)`);
  });

  it('Fix10 X2: draws the kernel above the stack, with its address once the program is loaded', () => {
    const { container } = renderLesson(Lesson);
    const kernel = () => screen.getByRole('region', { name: strings.en['region.kernel'] });
    const regions = screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'));
    expect(regions.indexOf(strings.en['region.kernel'])).toBeLessThan(
      regions.indexOf(strings.en['region.stack']),
    );
    expect(kernel().textContent).toContain(strings.en['region.kernel.note']);
    const loaded = simulate().findIndex((s) => s.state.loaded);
    stepTo(container, loaded);
    expect(kernel().textContent).toContain(KERNEL_ADDR);
  });
});

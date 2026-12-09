import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import { strings } from './strings';
import Lesson from './Lesson';
import { PRESETS } from './presets';

afterEach(cleanup);

describe('resource-allocation-graph edges', () => {
  it('every edge meets a resource exactly on the top edge of its box', () => {
    for (const p of PRESETS) {
      const { container } = renderLesson(Lesson, { search: `?preset=${p.id}` });
      const top = Math.min(
        ...[...container.querySelectorAll('svg rect')].map((r) => Number(r.getAttribute('y'))),
      );
      const lines = [...container.querySelectorAll('svg g > line')];
      expect(lines.length, p.id).toBeGreaterThan(0);
      for (const l of lines) {
        const ys = [Number(l.getAttribute('y1')), Number(l.getAttribute('y2'))];
        expect(
          ys.some((y) => Math.abs(y - top) < 1e-9),
          `${p.id}: ${ys.join(',')}`,
        ).toBe(true);
      }
      cleanup();
    }
  });
});

// Fix16 L-U12-04: the deadlock verdict still said "finished: nobody yet".
describe('resource-allocation-graph finish order at the verdict', () => {
  it.each(['deadlock', 'cycle-dead'])('%s ends with "nobody", not "nobody yet"', (preset) => {
    const { container } = renderLesson(Lesson, { search: `?preset=${preset}` });
    expect(container.textContent).toContain(`${strings.en['order.title']}: nobody yet`);
    stepTo(container, stepCount(container) - 1);
    expect(container.textContent).toContain(`${strings.en['order.title']}: nobody`);
    expect(container.textContent).not.toContain('nobody yet');
  });
});

// Fix16 M-U12-02: Try this (R1 → 2 instances) leaves only P1 and P2, both on the cycle; the
// explanation said it "depends on processes outside the cycle".
it('the multi-instance explanation covers a free instance on the cycle', () => {
  expect(strings.en['verdict.explain.multi']).toContain('an instance on the cycle is free');
  expect(strings.en['verdict.explain.multi']).not.toContain('outside the cycle');
  expect(strings['zh-TW']['verdict.explain.multi']).toContain('環上的資源是否還有空閒實例');
});

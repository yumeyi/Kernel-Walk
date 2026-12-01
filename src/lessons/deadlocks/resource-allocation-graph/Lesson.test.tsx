import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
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

import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepTo } from '../../_testRender';
import { SCENARIOS, simulate } from './engine';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('context-switch CPU card (S-processes-02)', () => {
  it('in kernel mode, says the registers shown are the user context, not what the CPU runs', () => {
    const note = strings.en['cpu.userCtx'];
    for (const sc of SCENARIOS) {
      const trace = simulate(sc);
      const { container } = renderLesson(Lesson, { search: `?scenario=${sc}` });
      for (const [i, step] of trace.entries()) {
        stepTo(container, i);
        expect(container.textContent?.includes(note), `${sc} step ${i}`).toBe(step.state.kernel);
      }
      cleanup();
    }
  });
});

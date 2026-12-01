import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';

afterEach(cleanup);

// Fix4 S-distributed-systems-01: a side-panel "Algorithms" tab repeated the stage PresetStrip
// button for button; the presets now exist once, on the stage.
describe('distributed-coordination presets', () => {
  it('shows each preset button once', () => {
    const { container } = renderLesson(Lesson, { locale: 'en' });
    // the algorithm ScenarioTabs share a label with one preset; they pick the algorithm only
    const buttons = [...container.querySelectorAll('button')].filter(
      (b) => !b.closest('[role="group"][aria-label="Algorithm"]'),
    );
    const labels = buttons.map((b) => b.textContent?.trim());
    for (const p of PRESETS)
      expect(
        labels.filter((l) => l === p.label.en),
        p.id,
      ).toHaveLength(1);
  });
});

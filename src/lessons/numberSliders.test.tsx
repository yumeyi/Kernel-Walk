import { act, cleanup, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from './_testRender';

/**
 * Every number box of every lesson's sliders, after a fraction is typed and committed, shows the
 * value the lesson actually uses (the slider's aria-valuetext). Lessons round counts, ticks and bit
 * widths; the box once kept showing “2.3” while the simulation ran with 2 (timer-protection,
 * shared-memory, exploit-mitigations and about thirty more).
 */
const mods = import.meta.glob<{ default: React.ComponentType }>([
  './*/*/Lesson.tsx',
  '!./_templates/**',
]);

describe('slider number boxes show the value in use', () => {
  for (const [path, load] of Object.entries(mods)) {
    const id = path.replace(/^\.\//, '').replace(/\/Lesson\.tsx$/, '');
    it(id, async () => {
      const Lesson = (await load()).default;
      const { container } = renderLesson(Lesson);
      const bad: string[] = [];
      try {
        const tabs = [null, ...container.querySelectorAll<HTMLElement>('[role="tab"]')];
        for (const tab of tabs) {
          if (tab)
            act(() => {
              fireEvent.click(tab);
            });
          for (const range of container.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
            if (range.getAttribute('aria-label') === 'Step position') continue;
            const row = range.parentElement!;
            const box = row.querySelector<HTMLInputElement>('input[inputmode="decimal"]');
            const v = Number(box?.value);
            if (!box || !Number.isFinite(v)) continue;
            act(() => {
              fireEvent.change(box, { target: { value: String(v + 0.4) } });
              fireEvent.blur(box);
            });
            const real = parseFloat(range.getAttribute('aria-valuetext') ?? '');
            if (Number(box.value) !== real)
              bad.push(
                `${row.querySelector('label')?.textContent}: box ${box.value}, in use ${real}`,
              );
          }
        }
      } finally {
        cleanup();
      }
      expect(bad).toEqual([]);
    });
  }
});

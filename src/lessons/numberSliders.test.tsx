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

/**
 * Fix16 M-U19-02: one arrow-key step up from a slider's low end changes the value. A log slider
 * packs several positions into one value there; when the lesson rounds in `onChange` (instead of
 * passing `integer` or `quantize`), the value rounds back and the arrow keys never move it.
 */
const STEP_PENDING: Record<string, string> = {};

describe('an arrow step at a slider’s low end moves the value', () => {
  const run = async (id: string) => {
    const Lesson = (await mods[`./${id}/Lesson.tsx`]!()).default;
    const { container } = renderLesson(Lesson);
    const stuck: string[] = [];
    try {
      const tabs = [null, ...container.querySelectorAll<HTMLElement>('[role="tab"]')];
      for (const tab of tabs) {
        if (tab)
          act(() => {
            fireEvent.click(tab);
          });
        for (const range of container.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
          if (range.getAttribute('aria-label') === 'Step position') continue;
          if (!range.parentElement?.querySelector('input[inputmode="decimal"]')) continue;
          const min = Number(range.min);
          const step = Number(range.step) || 1;
          act(() => {
            fireEvent.change(range, { target: { value: String(min) } });
          });
          const before = range.getAttribute('aria-valuetext');
          act(() => {
            fireEvent.change(range, { target: { value: String(min + step) } });
          });
          if (range.getAttribute('aria-valuetext') === before)
            stuck.push(`${range.parentElement.querySelector('label')?.textContent}: ${before}`);
        }
      }
    } finally {
      cleanup();
    }
    expect(stuck).toEqual([]);
  };
  const ids = Object.keys(mods).map((p) => p.replace(/^\.\//, '').replace(/\/Lesson\.tsx$/, ''));
  for (const id of ids) {
    if (id in STEP_PENDING) it.fails(`${id} (pending)`, () => run(id));
    else it(id, () => run(id));
  }
});

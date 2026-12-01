import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { setMissingStringHandler } from '@/i18n/locales';

/**
 * Render walk: every lesson, every scenario tab and preset button on the stage, every step.
 * Engine tests only see the keys a trace stores; views also build keys at runtime
 * (`` t(`do.${…}`) ``, `` t(`phase.${…}`) ``) and a missing one used to crash the lesson
 * (livelock did, on two-thread ticks). Here any lookup of a missing string, and any render error, fails the lesson.
 * Both locales define the same keys (registry.test.ts), so English is enough.
 */
const mods = import.meta.glob<{ default: React.ComponentType }>([
  './*/*/Lesson.tsx',
  '!./_templates/**',
]);

/** Steps walked per trace; long traces are sampled so one lesson stays fast. */
const MAX_STEPS = 150;

let missing: string[] = [];
let restore: (key: string) => void;
beforeAll(() => {
  restore = setMissingStringHandler((key) => missing.push(key));
});
afterAll(() => {
  setMissingStringHandler(restore);
});

function walkSteps(container: HTMLElement) {
  const next = () => container.querySelector<HTMLButtonElement>('button[aria-label="Next step"]');
  const scrub = container.querySelector<HTMLInputElement>(
    'input[type="range"][aria-label="Step position"]',
  );
  const total = scrub ? Number(scrub.max) + 1 : 0;
  if (scrub && total > MAX_STEPS) {
    // sample evenly, always including the last step
    for (let k = 0; k <= MAX_STEPS; k++) {
      const i = Math.round((k * (total - 1)) / MAX_STEPS);
      act(() => {
        fireEvent.change(scrub, { target: { value: String(i) } });
      });
    }
    return;
  }
  for (let n = 0; n < MAX_STEPS; n++) {
    const b = next();
    if (!b || b.disabled) return;
    act(() => {
      fireEvent.click(b);
    });
  }
}

/** Scenario tabs and preset strips: groups of aria-pressed buttons outside the player. */
function choiceButtons(container: HTMLElement): string[][] {
  const groups = [...container.querySelectorAll<HTMLElement>('[role="group"][aria-label]')].filter(
    (g) =>
      g.getAttribute('aria-label') !== 'Step position' &&
      g.getAttribute('aria-label') !== 'Jump between events' &&
      g.querySelectorAll('button[aria-pressed]').length > 1,
  );
  return groups.map((g) =>
    [...g.querySelectorAll<HTMLButtonElement>(':scope button[aria-pressed]')].map(
      (b) => `${g.getAttribute('aria-label')}\u0000${b.textContent ?? ''}`,
    ),
  );
}

function clickChoice(container: HTMLElement, id: string): boolean {
  const [group, text] = id.split('\u0000');
  const g = [...container.querySelectorAll<HTMLElement>('[role="group"][aria-label]')].find(
    (x) => x.getAttribute('aria-label') === group,
  );
  const b = [...(g?.querySelectorAll<HTMLButtonElement>('button[aria-pressed]') ?? [])].find(
    (x) => (x.textContent ?? '') === text,
  );
  if (!b || b.disabled) return false;
  act(() => {
    fireEvent.click(b);
  });
  return true;
}

describe('render walk: every scenario, preset and step renders with existing strings', () => {
  for (const [path, load] of Object.entries(mods)) {
    const id = path.replace(/^\.\//, '').replace(/\/Lesson\.tsx$/, '');
    it(
      id,
      async () => {
        missing = [];
        const errors: string[] = [];
        const onError = (e: ErrorEvent) => errors.push(String(e.error ?? e.message));
        window.addEventListener('error', onError);
        const Lesson = (await load()).default;
        const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
          initialEntries: ['/en/lessons/x'],
        });
        const { container } = render(
          <I18nProvider locale="en">
            <RouterProvider router={router} />
          </I18nProvider>,
        );
        try {
          walkSteps(container);
          // every option of every choice group, each walked from its first step
          for (const group of choiceButtons(container))
            for (const choice of group) if (clickChoice(container, choice)) walkSteps(container);
        } catch (e) {
          errors.push(String(e));
        } finally {
          window.removeEventListener('error', onError);
          cleanup();
        }
        expect(errors, 'render errors').toEqual([]);
        expect([...new Set(missing)], 'missing strings').toEqual([]);
        // Large lessons (nvm-ssd walks every preset step) take ~3 s alone and exceed the default
        // 5 s when the whole suite runs in parallel.
      },
      20_000,
    );
  }
});

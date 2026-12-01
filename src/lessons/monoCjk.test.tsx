import { cleanup, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';

const mods = import.meta.glob<{ default: React.ComponentType }>([
  './*/*/Lesson.tsx',
  '!./_templates/**',
]);
// Han characters plus the full-width punctuation zh-TW text uses.
const CJK = /\p{Script=Han}|[（）：；，。、「」？！]/u;

// CLAUDE.md UI rule: monospace fonts space CJK characters too widely, so Chinese text must not
// be set in `font-mono` (code, addresses and bit strings only).
describe('no Chinese text in font-mono (zh-TW, initial render)', () => {
  for (const [path, load] of Object.entries(mods)) {
    const id = path.replace(/^\.\//, '').replace(/\/Lesson\.tsx$/, '');
    it(id, async () => {
      const Lesson = (await load()).default;
      const router = createMemoryRouter([{ path: '/:lang/lessons/x', element: <Lesson /> }], {
        initialEntries: ['/zh-TW/lessons/x'],
      });
      const { container } = render(
        <I18nProvider locale="zh-TW">
          <RouterProvider router={router} />
        </I18nProvider>,
      );
      const bad = new Set<string>();
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!CJK.test(n.textContent ?? '') || n.parentElement?.closest('title, .sr-only')) continue;
        // The nearest font-family utility decides the font; `font-sans` may override an outer mono.
        const font = n.parentElement?.closest('.font-mono, .font-sans');
        if (font?.classList.contains('font-mono') && !font.closest('pre')) {
          bad.add(
            `<${font.tagName.toLowerCase()} class="${font.getAttribute('class')}">: ${n.textContent!.trim().slice(0, 30)}`,
          );
        }
      }
      cleanup();
      expect([...bad]).toEqual([]);
    });
  }
});

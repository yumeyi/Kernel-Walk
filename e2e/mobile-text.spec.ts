import { expect, test } from '@playwright/test';
import {
  lessonPaths,
  measureFirstLast,
  MIN_TEXT_PX,
  openLesson,
} from '../scripts/mobile-text-measure.mjs';

/**
 * Mobile SVG text guard (ARCHITECTURE §8): on a phone, every lesson stage's SVG text renders at
 * 10 px or more, at the first and the last step, in both languages, and any horizontal overflow
 * in the stage happens inside a ScrollArea (which shows the scroll hint). Widths are compared
 * with `clientWidth`, since a phone's `innerWidth` grows with wide content.
 * `node scripts/mobile-text-report.mjs` prints the same measurements for every lesson.
 */
test.describe('mobile: stage text ≥ 10 px, overflow only inside a ScrollArea', () => {
  test.skip(({ isMobile }) => !isMobile, 'mobile only');
  test.setTimeout(60_000);
  for (const path of lessonPaths()) {
    test(path, async ({ page, baseURL }) => {
      const bad: string[] = [];
      for (const locale of ['en', 'zh-TW']) {
        await openLesson(page, baseURL ?? '', locale, path);
        const { first, last } = await measureFirstLast(page);
        for (const [where, m] of [
          ['first', first],
          ['last', last],
        ] as const) {
          if (!m) continue;
          if (m.minText !== null && m.minText < MIN_TEXT_PX)
            bad.push(`${locale} ${where}: “${m.smallest}” is ${m.minText} px`);
          for (const o of m.overflows)
            if (!o.inScrollArea) bad.push(`${locale} ${where}: ${o.el} overflows by ${o.by} px`);
          if (m.pageOverflow) bad.push(`${locale} ${where}: the page scrolls sideways`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});

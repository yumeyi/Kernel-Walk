import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Theme = 'light' | 'dark';
const THEMES: Theme[] = ['light', 'dark'];
const LOCALES = ['en', 'zh-TW'] as const;

function discoverLessonPaths(): string[] {
  const root = join(process.cwd(), 'src/lessons');
  const paths: string[] = [];
  for (const ch of readdirSync(root)) {
    if (ch.startsWith('_') || !statSync(join(root, ch)).isDirectory()) continue;
    for (const id of readdirSync(join(root, ch))) {
      if (existsSync(join(root, ch, id, 'meta.ts'))) paths.push(`${ch}/${id}`);
    }
  }
  return paths.sort();
}

async function scan(page: Page, route: string, theme: Theme) {
  // Set the theme before first paint, as a returning visitor would have it saved.
  await page.addInitScript((t) => localStorage.setItem('osx.theme', t), theme);
  await page.goto(`/#${route}`);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  // Wait for lazy lesson/prose chunks so the scan sees the finished page.
  await page.waitForLoadState('networkidle');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n` +
      v.nodes
        .slice(0, 3)
        .map((n) => {
          const d = n.any[0]?.data as
            { fgColor?: string; bgColor?: string; contrastRatio?: number } | undefined;
          const colors = d?.fgColor ? ` [${d.fgColor} on ${d.bgColor}, ${d.contrastRatio}]` : '';
          return `    ${n.target.join(' ')}${colors}`;
        })
        .join('\n'),
  );
  expect(summary, `${route} [${theme}]`).toEqual([]);
}

test.describe('axe: system in motion, every detail tab', () => {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      test(`${locale} (${theme})`, async ({ page }) => {
        await scan(
          page,
          `/${locale}/system?scenario=memory-access&variant=fault&step=10&detail=1`,
          theme,
        );
        const tabs = page.getByRole('tab');
        const count = await tabs.count();
        expect(count).toBe(5);
        for (let i = 1; i < count; i++) {
          await tabs.nth(i).click();
          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
            .analyze();
          expect(
            results.violations.map(
              (v) =>
                `${v.id}: ${v.nodes
                  .map((n) => n.target.join(' '))
                  .slice(0, 3)
                  .join(', ')}`,
            ),
            `tab ${i} [${theme}]`,
          ).toEqual([]);
        }
      });
    }
  }
});

test.describe('axe: system in motion, wide expanded detail dashboard', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      test(`${locale} (${theme})`, async ({ page }) => {
        await page.setViewportSize({ width: 1600, height: 900 });
        await scan(
          page,
          `/${locale}/system?scenario=memory-access&variant=fault&step=10&detail=1`,
          theme,
        );
        await expect(page.getByTestId('detail-grid')).toBeVisible();
      });
    }
  }
});

test.describe('axe: shared pages', () => {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      for (const page of [
        '',
        '/glossary',
        '/path',
        '?view=map',
        '?view=map&focus=cpu-scheduler',
        '/system',
        '/system?scenario=read-file&cores=2&step=11',
        '/system?scenario=memory-access&variant=fault&step=4',
        '/system?scenario=timer&cores=2&step=7',
      ]) {
        test(`${locale}${page || ' home'} (${theme})`, async ({ page: p }) => {
          await scan(p, `/${locale}${page}`, theme);
        });
      }
    }
  }
});

// The lesson sweep is slow, so it runs on the desktop project only; layout-specific checks above
// run on both. Locale and theme alternate so every lesson is scanned in both, across the sweep.
test.describe('axe: every lesson', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');
  test.setTimeout(60_000);
  discoverLessonPaths().forEach((path, i) => {
    test(path, async ({ page }) => {
      await scan(page, `/${LOCALES[i % 2]}/${path}`, THEMES[(i >> 1) % 2]!);
    });
  });
});

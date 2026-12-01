import { expect, test, type Page } from '@playwright/test';

/**
 * Screenshot the lesson stage (stage, controls and narration) at every step of every scenario tab
 * and preset, in both languages. Run through scripts/visual-diff.sh, which records a base build
 * first and then compares the current build: every changed pixel shows up as a diff image.
 */
const lessons = (process.env.VISUAL_LESSONS ?? '').split(',').filter(Boolean);
/** Steps captured per scenario; long traces are cut here (the diff names the last step shot). */
const MAX_STEPS = Number(process.env.VISUAL_MAX_STEPS ?? 40);

async function choices(page: Page): Promise<{ group: string; label: string }[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('main [role="group"][aria-label]'))
      .filter((g) => g.querySelectorAll('button[aria-pressed]').length > 1)
      .flatMap((g) =>
        Array.from(g.querySelectorAll('button[aria-pressed]')).map((b) => ({
          group: g.getAttribute('aria-label')!,
          label: (b.textContent ?? '').trim(),
        })),
      ),
  );
}

test.describe('step screenshots', () => {
  test.skip(lessons.length === 0, 'set VISUAL_LESSONS (scripts/visual-diff.sh does)');
  test.setTimeout(600_000);
  for (const path of lessons) {
    for (const locale of ['en', 'zh-TW'] as const) {
      test(`${path} ${locale}`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(`/#/${locale}/${path}`);
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        await page.waitForLoadState('networkidle');
        const stage = page.locator('main section.card:has(.wb-stage)').first();
        const next = page.locator(
          'main button[aria-label="Next step"], main button[aria-label="下一步"]',
        );
        const name = path.replace('/', '__');
        const walk = async (tag: string) => {
          for (let i = 0; i < MAX_STEPS; i++) {
            await expect
              .soft(stage)
              .toHaveScreenshot(`${name}/${locale}/${tag}/${String(i).padStart(3, '0')}.png`);
            if (
              (await next.count()) !== 1 ||
              !(await next.isEnabled({ timeout: 2_000 }).catch(() => false))
            )
              return;
            await next.click({ timeout: 10_000 });
          }
        };
        await walk('start');
        for (const [k, c] of (await choices(page)).entries()) {
          const button = page
            .getByRole('group', { name: c.group, exact: true })
            .getByRole('button', { name: c.label, exact: true });
          if (
            (await button.count()) !== 1 ||
            !(await button.isEnabled({ timeout: 2_000 }).catch(() => false))
          )
            continue;
          await button.click({ timeout: 10_000 });
          await walk(`choice${String(k).padStart(2, '0')}`);
        }
      });
    }
  }
});

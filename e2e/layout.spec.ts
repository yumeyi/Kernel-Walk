import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Layout checks on every lesson.
 *
 * 1. Stray scrollbars. `overflow-x: auto` silently turns `overflow-y` into `auto` too, so content even
 *    1 px taller than its box shows a vertical scrollbar wherever scrollbars are always visible
 *    (Windows, most Linux setups): the side-panel tab bar did, because its tabs had `-mb-px`.
 *    Elements meant to scroll vertically declare a height limit (`max-h-*`, `h-*`) or
 *    `overflow-y-auto`; anything else must not overflow vertically.
 *
 * 2. SVG text does not wrap. A label that grows (a longer wording, the other language) can run out of
 * the box it sits in (e.g. "at most 3 attempts (first try + retries)" in a
 * 134 px box). For every lesson, in both languages, for every scenario tab and preset button and at
 * the first and last step, each <text> whose centre lies in a <rect> must fit inside that rect
 * (the smallest one containing it), with 1.5 px of slack.
 */
function discoverLessonPaths(): string[] {
  const root = join(process.cwd(), 'src/lessons');
  const paths: string[] = [];
  for (const ch of readdirSync(root)) {
    if (ch.startsWith('_') || !statSync(join(root, ch)).isDirectory()) continue;
    for (const id of readdirSync(join(root, ch)))
      if (existsSync(join(root, ch, id, 'meta.ts'))) paths.push(`${ch}/${id}`);
  }
  return paths.sort();
}

/** Texts that are drawn outside their box on purpose: `<lesson> <text>` with the reason. */
const ALLOWED: Record<string, string> = {};

/** A click on one choice can remove another (explorer views): never wait for a vanished button. */
const enabled = (l: Locator) => l.isEnabled({ timeout: 2_000 }).catch(() => false);

async function strayScrollers(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('body *'))
      .filter((e) => {
        const cs = getComputedStyle(e);
        if (cs.overflowY !== 'auto' && cs.overflowY !== 'scroll') return false;
        if (e.clientHeight === 0 || e.scrollHeight <= e.clientHeight) return false;
        const cls = typeof e.className === 'string' ? e.className : '';
        return cs.maxHeight === 'none' && !/\b(max-)?h-|overflow-y-auto|overflow-auto/.test(cls);
      })
      .map(
        (e) =>
          `<${e.tagName.toLowerCase()} class="${String(e.className).slice(0, 80)}"> +${e.scrollHeight - e.clientHeight}px`,
      ),
  );
}

async function overflowing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const slack = 1.5;
    for (const svg of Array.from(document.querySelectorAll('main svg'))) {
      const rects = Array.from(svg.querySelectorAll('rect'))
        .map((r) => r.getBoundingClientRect())
        .filter((b) => b.width >= 16 && b.height >= 10);
      for (const text of Array.from(svg.querySelectorAll('text'))) {
        const label = (text.textContent ?? '').trim();
        if (!label) continue;
        const t = text.getBoundingClientRect();
        if (t.width === 0) continue;
        const cx = t.left + t.width / 2;
        const cy = t.top + t.height / 2;
        const box = rects
          .filter((b) => cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom)
          .sort((a, b) => a.width * a.height - b.width * b.height)[0];
        if (!box) continue;
        if (t.left < box.left - slack || t.right > box.right + slack)
          out.push(
            `"${label}" is ${Math.round(t.width)} px wide in a ${Math.round(box.width)} px box`,
          );
      }
    }
    return out;
  });
}

/** Scenario tabs and preset strips on the stage (groups of pressed/unpressed buttons). */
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

test.describe('layout: no stray scrollbars, svg text fits its box', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop only');
  test.setTimeout(120_000);
  for (const path of discoverLessonPaths()) {
    test(path, async ({ page }) => {
      const bad = new Set<string>();
      for (const locale of ['en', 'zh-TW']) {
        await page.goto(`/#/${locale}/${path}`);
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        await page.waitForLoadState('networkidle');
        const last = page.locator(
          'main button[aria-label="Last step"], main button[aria-label="最後一步"]',
        );
        const check = async (where: string) => {
          for (const o of await overflowing(page)) {
            const key = `${path} ${o.slice(1, o.indexOf('"', 1))}`;
            if (!(key in ALLOWED)) bad.add(`${locale} ${where}: ${o}`);
          }
        };
        await check('start');
        // every side-panel tab, since inactive panels are hidden
        const tabs = page.locator('main [role="tab"]');
        for (let i = 0; i < (await tabs.count()); i++) {
          await tabs.nth(i).click({ timeout: 10_000 });
          for (const s of await strayScrollers(page))
            bad.add(`${locale} tab ${i}: stray scrollbar ${s}`);
        }
        for (const s of await strayScrollers(page))
          bad.add(`${locale} start: stray scrollbar ${s}`);
        for (const c of await choices(page)) {
          const button = page
            .getByRole('group', { name: c.group, exact: true })
            .getByRole('button', { name: c.label, exact: true });
          if ((await button.count()) !== 1 || !(await enabled(button))) continue;
          // A view switch commits in a router transition: the old view's buttons stay for a moment
          // and then go. A choice that disappeared while we clicked it belongs to the other view.
          try {
            await button.click({ timeout: 3_000 });
          } catch (e) {
            if ((await button.count()) === 0) continue;
            throw e;
          }
          await check(`${c.label} first step`);
          if ((await last.count()) === 1 && (await enabled(last))) {
            await last.click({ timeout: 10_000 });
            await check(`${c.label} last step`);
          }
        }
      }
      expect([...bad]).toEqual([]);
    });
  }
});

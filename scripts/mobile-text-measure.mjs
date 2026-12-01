// Shared by scripts/mobile-text-report.mjs and e2e/mobile-text.spec.ts (ARCHITECTURE §8).
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Smallest SVG text a reader must see on a phone, in CSS px. */
export const MIN_TEXT_PX = 10;

/** `chapter/lesson` for every lesson folder with a meta.ts, sorted. */
export function lessonPaths(root = join(process.cwd(), 'src/lessons')) {
  const out = [];
  for (const ch of readdirSync(root)) {
    if (ch.startsWith('_') || !statSync(join(root, ch)).isDirectory()) continue;
    for (const id of readdirSync(join(root, ch)))
      if (existsSync(join(root, ch, id, 'meta.ts'))) out.push(`${ch}/${id}`);
  }
  return out.sort();
}

/**
 * Runs in the page. The smallest rendered size of visible SVG text in the lesson (`main`, so charts
 * outside the stage count too: font size × the SVG's screen scale), the text that has it, and every horizontally
 * overflowing box in the stage (the stage itself and scrolling descendants), each marked as
 * inside a ScrollArea or not. Widths are compared with `clientWidth`: on phones `innerWidth`
 * grows with wide content.
 */
export function measureStage() {
  const stage = document.querySelector('.wb-stage');
  if (!stage) return null;
  let min = Infinity;
  let smallest = '';
  const root = document.querySelector('main') ?? stage;
  for (const text of Array.from(root.querySelectorAll('svg text'))) {
    const label = (text.textContent ?? '').trim();
    if (!label) continue;
    const box = text.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const ctm = text.getScreenCTM();
    if (!ctm) continue;
    const scale = Math.hypot(ctm.a, ctm.b);
    const px = parseFloat(getComputedStyle(text).fontSize) * scale;
    if (px < min) {
      min = px;
      smallest = label.slice(0, 40);
    }
  }
  const overflows = [];
  const boxes = [stage, ...Array.from(stage.querySelectorAll('*'))];
  for (const el of boxes) {
    const ox = getComputedStyle(el).overflowX;
    if (el !== stage && ox !== 'auto' && ox !== 'scroll') continue;
    if (el.scrollWidth <= el.clientWidth + 1) continue;
    const inScrollArea = el.classList.contains('scroll-area');
    overflows.push({
      el:
        el === stage
          ? 'stage'
          : `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`,
      by: el.scrollWidth - el.clientWidth,
      inScrollArea,
    });
  }
  const de = document.documentElement;
  return {
    minText: Number.isFinite(min) ? Math.round(min * 10) / 10 : null,
    smallest,
    overflows,
    pageOverflow: de.scrollWidth > de.clientWidth + 1,
  };
}

/** Load a lesson page and wait until it has rendered. */
export async function openLesson(page, baseURL, locale, path) {
  await page.goto(`${baseURL}/#/${locale}/${path}`);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  await page.waitForLoadState('networkidle');
}

/** Measure at the first step, then (when the lesson has a player) at the last step. */
export async function measureFirstLast(page) {
  const first = await page.evaluate(measureStage);
  const last = page.locator(
    'main button[aria-label="Last step"], main button[aria-label="最後一步"]',
  );
  let end = null;
  if ((await last.count()) === 1 && (await last.isEnabled().catch(() => false))) {
    await last.click({ timeout: 10_000 });
    end = await page.evaluate(measureStage);
  }
  return { first, last: end };
}

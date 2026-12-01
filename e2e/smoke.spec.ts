import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

/** Dynamically discover all implemented lesson routes (`<chapter>/<lesson>`) from disk. */
function discoverLessonPaths(): string[] {
  const root = join(process.cwd(), 'src/lessons');
  const paths: string[] = [];
  for (const ch of readdirSync(root)) {
    if (ch.startsWith('_')) continue;
    const chDir = join(root, ch);
    if (!statSync(chDir).isDirectory()) continue;
    for (const id of readdirSync(chDir)) {
      if (existsSync(join(chDir, id, 'meta.ts'))) paths.push(`${ch}/${id}`);
    }
  }
  return paths.sort();
}

test('root redirects to a locale and the overview lists chapters', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/#\/(en|zh-TW)$/);
  await page.goto('/#/en');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('step by step');
  await expect(page.getByRole('heading', { name: /CPU Scheduling$/ })).toBeVisible();
});

test('CPU scheduler: play, step with keyboard, click Gantt to seek, switch language and theme', async ({
  page,
}) => {
  await page.goto('/#/en/cpu-scheduling/cpu-scheduler');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CPU Scheduling Simulator');
  const position = page.getByText(/Step \d+ of \d+/);
  await expect(position).toHaveText('Step 1 of 18');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(position).toHaveText('Step 3 of 18');
  await page.keyboard.press('End');
  await expect(page.getByText('all processes have finished')).toBeVisible();

  // Click a Gantt bar to jump directly to its start time.
  await page.getByRole('button', { name: 'P3 9–10' }).click();
  await expect(position).toHaveText('Step 10 of 18');

  await page.getByRole('tab', { name: 'Metrics' }).click();
  await expect(page.getByText('Avg waiting').first()).toBeVisible();

  await page.keyboard.press('l');
  await expect(page).toHaveURL(/#\/zh-TW\/cpu-scheduling\/cpu-scheduler$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CPU 排程模擬器');

  const html = page.locator('html');
  const before = await html.getAttribute('data-theme');
  await page.keyboard.press('t');
  await expect(html).not.toHaveAttribute('data-theme', before ?? '');
});

test('course map: select a chapter, expand it, browse a lesson and come back', async ({ page }) => {
  await page.goto('/#/en');
  await page.getByRole('button', { name: 'Course map' }).click();
  await expect(page).toHaveURL(/\?view=map$/);
  const map = page.getByRole('group', { name: 'Course map of all chapters and lessons' });
  await map.getByRole('button', { name: 'Chapter 8 CPU Scheduling' }).click();
  const details = page.getByRole('complementary', { name: 'Details' });
  await expect(details.getByRole('heading', { name: /CPU Scheduling/ })).toBeVisible();
  await details.getByRole('button', { name: 'Show lessons' }).click();
  await map.getByRole('button', { name: /^8\.2 CPU Scheduling Simulator/ }).click();
  await expect(page).toHaveURL(/focus=cpu-scheduler/);
  await details.getByRole('link', { name: 'Browse' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CPU Scheduling Simulator');
  await page.goBack();
  await expect(details.getByRole('heading', { name: /CPU Scheduling Simulator/ })).toBeVisible();
});

test('system in motion: step through reading a file, open a lesson and come back', async ({
  page,
}) => {
  await page.goto('/#/en');
  // The header links there too (wide screens only); use the home page's display-mode switch.
  await page.getByRole('main').getByRole('link', { name: 'System in Motion', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('System in Motion');
  await page.getByRole('button', { name: 'Read a file' }).click();
  const position = page.getByText(/Step \d+ of \d+/);
  await expect(position).toHaveText('Step 1 of 18');
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await expect(position).toHaveText('Step 7 of 18');
  await expect(page.getByText('MMIO write: SQ doorbell')).toBeVisible();
  await expect(page).toHaveURL(/step=7/);
  await page
    .getByRole('link', { name: /I\/O Hardware/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('I/O Hardware');
  await page.goBack();
  await expect(position).toHaveText('Step 7 of 18');
  await page.getByRole('button', { name: 'Dual core' }).click();
  await expect(page.getByRole('group', { name: /three layers/ })).toContainText('CPU 1');
});

test('system in motion: detailed view expands into 2x2 grid on >=1536px and toggles/falls back cleanly', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop only');
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/#/zh-TW/system?scenario=read-file&step=2&detail=1');
  const grid = page.getByTestId('detail-grid');
  await expect(grid).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  for (const name of ['CPU', '行程', '記憶體', '時間與計數']) {
    await expect(grid.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const expandBtn = page.getByRole('button', { name: '全部展開', exact: true });
  await expandBtn.click();
  await expect(page.getByRole('tab')).toHaveCount(5);
  await expandBtn.click();
  await expect(grid).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByRole('tab')).toHaveCount(5);
  await expect(expandBtn).toHaveCount(0);
});

test('system in motion: every scenario plays to the end in both core modes', async ({ page }) => {
  const scenarios = [
    'Boot',
    'Run a program',
    'Press a key',
    'Read a file',
    'Access memory',
    'Timer interrupt',
    'Lock contention',
    'Receive a network packet',
    'Container vs. Virtual Machine',
  ];
  await page.goto('/#/en/system');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const cores of ['Single core', 'Dual core']) {
    await page.getByRole('button', { name: cores }).click();
    for (const name of scenarios) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(page.getByRole('button', { name, exact: true, pressed: true })).toBeVisible();
      await expect(page.getByText(/^Step 1 of \d+$/)).toBeVisible();
      await page.keyboard.press('End');
      await expect(page.getByText(/^Step (\d+) of \1$/)).toBeVisible();
      await expect(page.getByText('No message travels in this step.')).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test('a lesson links to the System in Motion step that uses it', async ({ page }) => {
  await page.goto('/#/en/io-systems/io-methods');
  const link = page.getByRole('link', { name: /^Read a file: .*, step \d+$/ });
  await expect(link).toBeVisible();
  const step = Number((await link.textContent())!.match(/step (\d+)/)![1]);
  await link.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('System in Motion');
  await expect(page.getByText(`Step ${step} of 18`)).toBeVisible();
  // The step really lists the lesson it came from.
  await expect(
    page.getByRole('link', { name: /Polling, Interrupts and DMA/ }).first(),
  ).toBeVisible();
});

test('a quiz "open in the simulator" button loads its preset on the first click', async ({
  page,
}) => {
  await page.goto('/#/en/ipc/message-passing');
  const target = page.getByRole('button', { name: /^Non-blocking/ });
  await expect(target).toHaveAttribute('aria-pressed', 'false');
  // Q2 opens the non-blocking preset (capacity 2); one click must be enough.
  await page.getByRole('button', { name: 'Open this data in the simulator' }).nth(1).click();
  await expect(page).toHaveURL(/preset=nonblocking/);
  await expect(target).toHaveAttribute('aria-pressed', 'true');
  // the back button restores the previous URL, and the simulator follows it
  await page.goBack();
  await expect(page).not.toHaveURL(/preset=nonblocking/);
  await expect(target).toHaveAttribute('aria-pressed', 'false');
});

test('editing the address of a freshly opened lesson re-applies its parameters', async ({
  page,
}) => {
  await page.goto('/#/en/processes/process-states');
  const lifecycle = page.getByRole('button', { name: /^A normal life/ });
  const illegal = page.getByRole('button', { name: 'Illegal moves are refused' });
  await expect(lifecycle).toHaveAttribute('aria-pressed', 'true');
  // An edited address (no history state, so the router keeps key "default") is a POP.
  await page.evaluate(() => {
    location.hash = '#/en/processes/process-states?preset=illegal';
  });
  await expect(illegal).toHaveAttribute('aria-pressed', 'true');
  await expect(lifecycle).toHaveAttribute('aria-pressed', 'false');
  await page.goBack();
  await expect(lifecycle).toHaveAttribute('aria-pressed', 'true');
});

test('tabbing through a number box keeps the preset and the action log', async ({ page }) => {
  await page.goto('/#/en/classic-problems/bounded-buffer?preset=correct');
  const position = page.locator('main span[aria-live="off"]').first();
  await expect(position).toHaveText(/of 37/);
  const before = await position.textContent();
  const capacity = page.getByLabel('Buffer slots (1–6)');
  await capacity.focus();
  await capacity.press('Tab');
  await expect(page).toHaveURL(/preset=correct/);
  await expect(position).toHaveText(before ?? '');
});

test('skip link keeps the learner on the lesson page under HashRouter', async ({ page }) => {
  await page.goto('/#/en/cpu-scheduling/cpu-scheduler?preset=srtf');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CPU Scheduling Simulator');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.focus();
  await skip.press('Enter');
  await expect(page).toHaveURL(/#\/en\/cpu-scheduling\/cpu-scheduler\?preset=srtf$/);
});

test('changing the algorithm re-runs the simulation', async ({ page }) => {
  await page.goto('/#/en/cpu-scheduling/cpu-scheduler');
  await page.getByLabel('Algorithm').selectOption('srtf');
  await page.keyboard.press('End');
  await page.getByRole('tab', { name: 'Metrics' }).click();
  await expect(page.locator('dd').first()).toHaveText('2.50');
});

test('long inline code in lesson prose wraps instead of widening the page', async ({ page }) => {
  await page.goto('/#/zh-TW/synchronization/lock-free');
  await page.getByText('java.util.concurrent.ConcurrentLinkedQueue').waitFor();
  // On a phone the layout viewport (innerWidth) grows with the content: compare with clientWidth.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('no horizontal page scroll on overview and every implemented lesson', async ({ page }) => {
  const routes = ['/#/en', '/#/zh-TW/system', ...discoverLessonPaths().map((p) => `/#/zh-TW/${p}`)];
  for (const path of routes) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    // On a phone the layout viewport (innerWidth) grows with the content: compare with clientWidth.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('walkthrough: interrupts scenario switch, nested stack and chapter drawer', async ({
  page,
}) => {
  await page.goto('/#/en/hardware/interrupts');
  await page.getByRole('button', { name: 'Nested interrupts & masking' }).click();
  await expect(page).toHaveURL(/scenario=nested/);
  await expect(page.getByText(/Step 1 of \d+/)).toBeVisible();
  const frames = page.locator('section[aria-label="Kernel stack (saved contexts)"] li');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('pending (masked)')).toBeVisible();
  await expect(frames).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(frames).toHaveCount(2);
  await page.keyboard.press('End');
  await expect(frames).toHaveCount(0);

  // Open chapter drawer and navigate directly to another lesson.
  await page.getByRole('button', { name: 'Lessons' }).click();
  await page
    .locator('#lesson-toc-drawer')
    .getByRole('link', { name: /^7\.1(?!\d)/ })
    .click();
  await expect(page).toHaveURL(/#\/en\/threads\/thread-concept$/);
});

test('explorer: selecting a region explains it and highlights code', async ({ page }) => {
  await page.goto('/#/zh-TW/threads/thread-concept');
  await page.locator('[data-hotspot="data"]').first().click();
  await expect(page.getByText('行程內所有執行緒共用')).toBeVisible();
  await page.getByRole('tab', { name: '程式碼' }).click();
  await expect(page.locator('[aria-current="step"]').first()).toContainText('counter');
  await page.locator('[data-hotspot="stack"]').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('每個執行緒私有')).toBeVisible();
});

test('calculator: hard-disk EAT, clean inequality formula and budget', async ({ page }) => {
  await page.goto('/#/en/virtual-memory/paging-performance');
  await expect(page.getByText('2.6 µs').first()).toBeVisible();
  await expect(page.getByText('26× the fault-free time')).toBeVisible();
  await expect(page.getByText(/1 per 499,990 accesses/)).toBeVisible();
  await expect(page.locator('figure').nth(1)).not.toContainText('= <');
  await expect(page.locator('figure').nth(1)).toContainText('≤');
  await page.getByRole('button', { name: /faults 400× rarer/ }).click();
  await expect(page.getByText('Within budget')).toBeVisible();
});

test('lesson prose renders Markdown tables (remark-gfm)', async ({ page }) => {
  for (const path of ['/#/en/hardware/interrupts', '/#/zh-TW/cpu-scheduling/scheduling-basics']) {
    await page.goto(path);
    await expect(page.locator('.prose table:visible').first()).toBeVisible();
    // Lesson prose and the conventions side tab are both MDX.
    for (const prose of await page.locator('.prose').all()) {
      await expect(prose).not.toContainText('|---|');
    }
  }
});

test('self-hosted compliance: zero external network requests and THIRD_PARTY_LICENSES.txt served', async ({
  page,
}) => {
  const external: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    if (/^https?:\/\//i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url)) {
      external.push(url);
    }
  });

  for (const path of ['/#/en', '/#/zh-TW']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
  expect(external).toEqual([]);

  const res = await page.request.get('/THIRD_PARTY_LICENSES.txt');
  expect(res.status()).toBe(200);
  const text = await res.text();
  expect(text).toContain('MIT');
  expect(text).toContain('SIL OPEN FONT LICENSE');
  expect(text).toContain('@fontsource-variable/inter');
  expect(text).toContain('@fontsource-variable/jetbrains-mono');
  expect(text).toContain('@fontsource-variable/noto-sans-tc');
  // Build tools whose code is copied into the bundle (Tailwind Preflight, Vite preload helper).
  expect(text).toContain('=== tailwindcss@');
  expect(text).toContain('Copyright (c) Tailwind Labs, Inc.');
  expect(text).toContain('=== vite@');
  // Only Vite's core license: the licenses of Vite's own bundled tools never reach the site.
  expect(text).not.toContain('# Licenses of bundled dependencies');
});

test('a try-it callout jumps back up to the simulator', async ({ page }) => {
  await page.goto('/#/zh-TW/cpu-scheduling/cpu-scheduler');
  const jump = page.getByRole('button', { name: '↑ 到上方操作' }).first();
  await jump.scrollIntoViewIfNeeded();
  await expect(page.locator('#lesson-sim')).not.toBeInViewport();
  await jump.click();
  await expect(page.locator('#lesson-sim')).toBeInViewport();
  await expect(page.locator('#lesson-sim')).toBeFocused();
});

// Render public/og-image.png (1200 × 630 social preview) with Playwright's Chromium.
// Usage: node scripts/og-image.mjs   — rerun after changing the site name or tagline.
// Uses the self-hosted fonts from node_modules (OFL 1.1) and the logo from public/favicon.svg.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const font = (pkg) =>
  pathToFileURL(join(root, 'node_modules/@fontsource-variable', pkg, 'index.css'));
const en = JSON.parse(readFileSync(join(root, 'src/i18n/en.json'), 'utf8'));
const logo = readFileSync(join(root, 'public/favicon.svg'), 'utf8');

const html = `<!doctype html>
<html><head><meta charset="utf-8" />
<link rel="stylesheet" href="${font('inter')}" />
<link rel="stylesheet" href="${font('noto-sans-tc')}" />
<style>
  html, body { margin: 0; width: 1200px; height: 630px; background: #0a0e16; }
  body { font-family: 'Inter Variable', 'Noto Sans TC Variable', sans-serif; padding: 128px 90px 0;
         box-sizing: border-box; }
  .logo svg { width: 120px; height: 120px; display: block; }
  h1 { margin: 44px 0 0; font-size: 92px; font-weight: 700; color: #e2e8f0; line-height: 1;
       letter-spacing: -0.02em; }
  .tag { margin-top: 30px; font-size: 38px; color: #60a5fa; }
  .sub { margin-top: 14px; font-size: 32px; color: #94a3b8; }
</style></head>
<body>
  <div class="logo">${logo}</div>
  <h1>${en['app.title']}</h1>
  <div class="tag">Watch an operating system work, step by step.</div>
  <div class="sub">逐步觀察作業系統如何運作 · English / 繁體中文</div>
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'og-image-'));
try {
  const file = join(dir, 'og.html');
  writeFileSync(file, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, 'public/og-image.png') });
  await browser.close();
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log('wrote public/og-image.png');

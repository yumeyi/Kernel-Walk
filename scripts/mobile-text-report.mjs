#!/usr/bin/env node
// Mobile text report (ARCHITECTURE §8): for every lesson × {en, zh-TW} on a Pixel 7 viewport, at the
// first and last step, the smallest rendered SVG text in the stage and any horizontal overflow
// (and whether it happens inside a ScrollArea). A measurement, not a test; e2e/mobile-text.spec.ts
// asserts the same limits.
//
//   npm run build && npx vite preview --port 4399 --strictPort &
//   node scripts/mobile-text-report.mjs [--base http://localhost:4399] [--out file] [chapter/lesson …]
import { writeFileSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';
import { lessonPaths, measureFirstLast, MIN_TEXT_PX, openLesson } from './mobile-text-measure.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const [v] = args.splice(i, 2).slice(1);
  return v;
};
const base = opt('--base', 'http://localhost:4399');
const out = opt('--out', null);
const only = args.filter((a) => !a.startsWith('--'));
const lessons = only.length ? only : lessonPaths();
const LOCALES = ['en', 'zh-TW'];
const CONCURRENCY = 4;

const browser = await chromium.launch();
const jobs = lessons.flatMap((l) => LOCALES.map((loc) => [l, loc]));
const results = [];

async function worker() {
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [lesson, locale] = job;
    try {
      await openLesson(page, base, locale, lesson);
      results.push({ lesson, locale, ...(await measureFirstLast(page)) });
    } catch (e) {
      results.push({ lesson, locale, error: String(e).split('\n')[0] });
    }
  }
  await ctx.close();
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
await browser.close();

results.sort((a, b) => a.lesson.localeCompare(b.lesson) || a.locale.localeCompare(b.locale));
const snaps = (r) => [r.first, r.last].filter(Boolean);
const minOf = (r) => {
  const v = snaps(r)
    .map((s) => s.minText)
    .filter((x) => x !== null);
  return v.length ? Math.min(...v) : null;
};
const overflowOf = (r) => snaps(r).flatMap((s) => s.overflows);
const small = results.filter((r) => minOf(r) !== null && minOf(r) < MIN_TEXT_PX);
const over = results.filter((r) => overflowOf(r).length || snaps(r).some((s) => s.pageOverflow));
const bare = over.filter(
  (r) => overflowOf(r).some((o) => !o.inScrollArea) || snaps(r).some((s) => s.pageOverflow),
);

const lines = [];
lines.push(`# Mobile text report — Pixel 7 (${base}), ${new Date().toISOString().slice(0, 10)}`);
lines.push(`# lesson × locale combos: ${results.length}`);
lines.push(`# smallest SVG text < ${MIN_TEXT_PX} px: ${small.length}`);
lines.push(`# stage horizontal overflow: ${over.length} (outside a ScrollArea: ${bare.length})`);
lines.push(`# errors: ${results.filter((r) => r.error).length}`);
lines.push('#');
lines.push('# Smallest text, worst first:');
for (const r of [...small].sort((a, b) => minOf(a) - minOf(b)))
  lines.push(`#   ${String(minOf(r)).padStart(4)} px  ${r.lesson} ${r.locale}`);
lines.push('#');
lines.push('# columns: lesson locale | min px first/last | smallest text | overflow (px, where)');
for (const r of results) {
  if (r.error) {
    lines.push(`${r.lesson} ${r.locale} | ERROR ${r.error}`);
    continue;
  }
  const f = r.first?.minText ?? '-';
  const l = r.last ? (r.last.minText ?? '-') : '·';
  const ov = overflowOf(r)
    .map((o) => `${o.el}+${o.by}${o.inScrollArea ? '(ScrollArea)' : ''}`)
    .filter((v, i, a) => a.indexOf(v) === i);
  if (snaps(r).some((s) => s.pageOverflow)) ov.push('PAGE');
  const flag = (minOf(r) !== null && minOf(r) < MIN_TEXT_PX) || bare.includes(r) ? '!' : ' ';
  lines.push(
    `${flag} ${r.lesson} ${r.locale} | ${f}/${l} | ${r.first?.smallest || r.last?.smallest || ''} | ${ov.join(' ') || '-'}`,
  );
}
const text = lines.join('\n') + '\n';
if (out) writeFileSync(out, text);
process.stdout.write(text);

import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '@/i18n/glossary';
import { LOCALES, stringTableProblems } from '@/i18n/locales';
import { SIMPLIFIED_RE } from '@/i18n/simplified';
import { PLANNED_CHAPTER_LESSONS, PLANNED_LESSON_IDS, plannedPosition } from './catalog';
import { CHAPTERS } from './parts';
import { LESSON_FILES, LESSONS } from './registry';
import type { QuizQuestion } from './types';
import curriculumText from '../../docs/CURRICULUM.md?raw';

// Separate globs so the check also sees files the registry itself does not load.
const engineTests = Object.keys(import.meta.glob(['./*/*/engine.test.ts', '!./_templates/**']));
const presetModules = import.meta.glob<{ PRESETS?: unknown[] }>(
  ['./*/*/presets.ts', '!./_templates/**'],
  { eager: true },
);
const quizModules = import.meta.glob<{ default: QuizQuestion[] }>(
  ['./*/*/quiz.ts', '!./_templates/**'],
  { eager: true },
);
const stringModules = import.meta.glob<{ strings?: Record<string, Record<string, string>> }>(
  ['./*/*/strings.ts', '!./_templates/**'],
  { eager: true },
);
const mdxRaw = import.meta.glob<string>(['./*/*/{content,conventions}.*.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
// Scan raw TS data files (meta, presets, quiz, model, code) for accidental Simplified Chinese.
const lessonDataRaw = import.meta.glob<string>(
  ['./*/*/{meta,presets,quiz,model,code}.ts', '!./_templates/**'],
  { query: '?raw', import: 'default', eager: true },
);

// Parse planned chapter → lesson IDs from docs/CURRICULUM.md to keep catalog.ts in sync.
function parsePlanCatalog(md: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  let ch: string | null = null;
  for (const line of md.split('\n')) {
    const h = /^#{2,6}\s+Ch\d+\s+.+?（([a-z0-9-]+)）\s*$/.exec(line);
    if (h) {
      ch = h[1]!;
      out[ch] = [];
      continue;
    }
    const r = /^\|\s*\d+\.\d+\s*\|.*?\(([a-z0-9-]+)\)\s*\|/.exec(line);
    if (r && ch) out[ch]!.push(r[1]!);
  }
  return out;
}

const isEmphasisWs = (ch: string) => !ch || /\s/.test(ch);
const isEmphasisPunct = (ch: string) => !!ch && /[\p{P}\p{S}]/u.test(ch);
const isLeftFlanking = (before: string, after: string) =>
  !isEmphasisWs(after) &&
  (!isEmphasisPunct(after) || isEmphasisWs(before) || isEmphasisPunct(before));
const isRightFlanking = (before: string, after: string) =>
  !isEmphasisWs(before) &&
  (!isEmphasisPunct(before) || isEmphasisWs(after) || isEmphasisPunct(after));

/**
 * Check CommonMark §6.2 left/right-flanking delimiter rules for `*` and `**` outside inline
 * code spans. CJK characters are treated as non-whitespace non-punctuation, so delimiters adjacent
 * to `<Term />`, `` `code` ``, or full-width punctuation fail unless properly flanked.
 */
function hasUnclosableEmphasis(line: string): boolean {
  const codeSpans = [...line.matchAll(/`[^`]*`/g)].map(
    (m) => [m.index ?? 0, (m.index ?? 0) + m[0].length] as const,
  );
  const inCode = (idx: number) => codeSpans.some(([a, b]) => idx >= a && idx < b);

  const strongAt = [...line.matchAll(/\*\*/g)].map((m) => m.index ?? 0).filter((i) => !inCode(i));
  for (let k = 0; k < strongAt.length; k++) {
    const i = strongAt[k]!;
    const before = line[i - 1] ?? '';
    const after = line[i + 2] ?? '';
    if (k % 2 === 0 && !isLeftFlanking(before, after)) return true;
    if (k % 2 === 1 && !isRightFlanking(before, after)) return true;
  }

  const singleAt: number[] = [];
  for (let i = 0; i < line.length; i++) {
    if (line[i] !== '*' || inCode(i) || line[i - 1] === '*' || line[i + 1] === '*') continue;
    const before = line[i - 1] ?? '';
    const after = line[i + 1] ?? '';
    if (isEmphasisWs(before) && isEmphasisWs(after)) continue;
    singleAt.push(i);
  }
  if (singleAt.length >= 2) {
    for (let k = 0; k < singleAt.length; k++) {
      const i = singleAt[k]!;
      const before = line[i - 1] ?? '';
      const after = line[i + 1] ?? '';
      if (k % 2 === 0 && !isLeftFlanking(before, after)) return true;
      if (k % 2 === 1 && !isRightFlanking(before, after)) return true;
    }
  }
  return false;
}

/** Count level-2 Markdown headings (`## ...`) outside fenced code blocks. */
function countH2(md: string): number {
  let inFence = false;
  let count = 0;
  for (const line of md.split('\n')) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^##\s+/.test(line)) count++;
  }
  return count;
}

/** Recurring lesson sections (CONTENT_GUIDE §1): [en, zh-TW]. */
const STANDARD_H2 = [['On real systems', '實際系統']] as const;

describe('lesson registry', () => {
  it('catalog.ts stays in sync with docs/CURRICULUM.md', () => {
    const fromPlan = parsePlanCatalog(curriculumText);
    expect(Object.keys(fromPlan)).toEqual(Object.keys(PLANNED_CHAPTER_LESSONS));
    for (const [ch, ids] of Object.entries(fromPlan)) {
      expect(PLANNED_CHAPTER_LESSONS[ch as keyof typeof PLANNED_CHAPTER_LESSONS], ch).toEqual(ids);
    }
    expect(PLANNED_LESSON_IDS.size).toBeGreaterThan(100);
  });

  it('glossary entries contain no Simplified Chinese and no redundant zh-TW parentheses', () => {
    for (const [id, entry] of Object.entries(GLOSSARY)) {
      expect(SIMPLIFIED_RE.test(entry['zh-TW']), `glossary ${id}`).toBe(false);
      expect(entry['zh-TW'].includes('（'), `glossary ${id} should omit parentheses`).toBe(false);
      if (entry.definition) {
        expect(SIMPLIFIED_RE.test(entry.definition['zh-TW']), `glossary def ${id}`).toBe(false);
      }
    }
  });

  it('has unique lesson ids', () => {
    const ids = LESSONS.map((l) => l.meta.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every chapter id is unique', () => {
    const ids = CHAPTERS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('no two lessons in the same chapter share the same order, and order matches catalog.ts', () => {
    const seen = new Set<string>();
    const lastPlannedPos = new Map<string, number>();
    for (const l of LESSONS) {
      const key = `${l.chapter.id}:${l.meta.order}`;
      expect(seen.has(key), `duplicate order ${key}`).toBe(false);
      seen.add(key);

      const pos = plannedPosition(l.chapter.id, l.meta.id);
      if (pos !== null) {
        const prev = lastPlannedPos.get(l.chapter.id) ?? 0;
        expect(
          pos,
          `${l.meta.id}: meta.order (${l.meta.order}) disagrees with catalog.ts position`,
        ).toBeGreaterThan(prev);
        lastPlannedPos.set(l.chapter.id, pos);
      }
    }
  });

  it('prerequisites form a DAG (no dependency cycles)', () => {
    const deps = new Map(LESSONS.map((l) => [l.meta.id, l.meta.prerequisites]));
    const state = new Map<string, 'visiting' | 'done'>();
    const visit = (id: string, stack: string[]) => {
      if (state.get(id) === 'done') return;
      expect(state.get(id), `prerequisite cycle: ${[...stack, id].join(' → ')}`).not.toBe(
        'visiting',
      );
      state.set(id, 'visiting');
      for (const next of deps.get(id) ?? []) {
        if (deps.has(next)) visit(next, [...stack, id]);
      }
      state.set(id, 'done');
    };
    for (const l of LESSONS) visit(l.meta.id, []);
  });

  it('prerequisites come earlier in the course (no forward references)', () => {
    // A later lesson belongs in prose as <LessonLink>, not as a prerequisite: the learning path
    // would otherwise pull a later chapter in front of this one.
    const pos = new Map(LESSONS.map((l, i) => [l.meta.id, i]));
    const late = LESSONS.flatMap((l, i) =>
      l.meta.prerequisites
        .filter((p) => (pos.get(p) ?? -1) > i)
        .map((p) => `${l.number} ${l.meta.id} → ${p}`),
    );
    expect(late).toEqual([]);
  });

  for (const l of LESSONS) {
    describe(l.meta.id, () => {
      it('has kebab-case id, titles/summaries, tags and references', () => {
        expect(l.meta.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        for (const loc of LOCALES) {
          expect(l.meta.title[loc].trim()).not.toBe('');
          expect(l.meta.summary[loc].trim()).not.toBe('');
          // summaries are plain text (page header, home cards, meta description)
          expect(l.meta.summary[loc]).not.toContain('`');
        }
        expect(l.meta.tags.length).toBeGreaterThan(0);
        expect(l.meta.references.length).toBeGreaterThan(0);
      });

      it('cites a source besides Operating System Concepts and lists that textbook last (CONTENT_GUIDE §5)', () => {
        const refs = l.meta.references;
        const isOsc = (r: string) => r.includes('Operating System Concepts');
        expect(refs.some((r) => !isOsc(r))).toBe(true);
        const first = refs.findIndex(isOsc);
        if (first >= 0) expect(refs.slice(first).every(isOsc)).toBe(true);
      });

      it('cites Operating System Concepts at most once, by title and edition only (CONTENT_GUIDE §5)', () => {
        const osc = l.meta.references.filter((r) => r.includes('Operating System Concepts'));
        expect(osc.length).toBeLessThanOrEqual(1);
        for (const r of osc)
          expect(r).toBe('Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.');
      });

      it('lists primary sources and official docs before other textbooks (CONTENT_GUIDE §5)', () => {
        // Entries are classified by their first author; a combined entry led by a paper counts as primary.
        const isOsc = (r: string) => r.includes('Operating System Concepts');
        const isBook = (r: string) =>
          !isOsc(r) &&
          /^(Arpaci-Dusseau|Stallings|Tanenbaum|Hennessy|Love —|Gregg|Stevens|Russinovich|Yosifovich|McDougall|Levine|Knuth|Herlihy|Downey|Liu —|Smith & Nair|Bryant)/.test(
            r,
          );
        const refs = l.meta.references.filter((r) => !isOsc(r));
        const firstBook = refs.findIndex(isBook);
        if (firstBook >= 0) expect(refs.slice(firstBook).every(isBook), refs.join('\n')).toBe(true);
      });

      it('cites Windows Internals 7th ed. Part 1 with all four authors, first author first (Fix11)', () => {
        for (const r of l.meta.references.filter((x) => x.includes('Windows Internals, 7th ed.')))
          expect(r).toMatch(
            /^Yosifovich, Ionescu, Russinovich, Solomon — Windows Internals, 7th ed\., Part 1\b/,
          );
      });

      it('has content in every language with matching section counts', () => {
        for (const loc of LOCALES)
          expect(LESSON_FILES.content).toContain(`${l.dir}/content.${loc}.mdx`);
        const enH2 = countH2(mdxRaw[`${l.dir}/content.en.mdx`] ?? '');
        const zhH2 = countH2(mdxRaw[`${l.dir}/content.zh-TW.mdx`] ?? '');
        expect(enH2).toBeGreaterThan(0);
        expect(zhH2, 'en and zh-TW MDX should have the same number of ## sections').toBe(enH2);
      });

      it('keeps its conventions in the side tab (both locales), never as a prose section', () => {
        const files = LOCALES.map((loc) => mdxRaw[`${l.dir}/conventions.${loc}.mdx`]);
        const inTab = files.some((f) => f !== undefined);
        // Simulators must state the rules their numbers follow (CONTENT_GUIDE §1).
        if (l.meta.type === 'sim') expect(inTab, `${l.dir}/conventions.*.mdx`).toBe(true);
        if (!inTab) return;
        files.forEach((f, i) => {
          expect(f?.trim(), `${l.dir}/conventions.${LOCALES[i]}.mdx`).toBeTruthy();
          // The tab supplies the title; the file holds only the rules (no headings, no try-it).
          expect(f).not.toMatch(/^#{1,6}\s/m);
          expect(f).not.toMatch(/<Note\b[^>]*kind="tip"/);
        });
      });

      it('uses the standard headings and try-it callout titles in both languages', () => {
        const en = mdxRaw[`${l.dir}/content.en.mdx`] ?? '';
        const zh = mdxRaw[`${l.dir}/content.zh-TW.mdx`] ?? '';
        // Recurring sections must read the same in every lesson and appear in both languages.
        for (const [enH, zhH] of STANDARD_H2) {
          const inEn = new RegExp(`^## ${enH}$`, 'm').test(en);
          const inZh = new RegExp(`^## ${zhH}$`, 'm').test(zh);
          expect(inZh, `"## ${enH}" ↔ "## ${zhH}" in ${l.dir}`).toBe(inEn);
        }
        // The model's rules live in conventions.<locale>.mdx (the side tab), not in the prose.
        expect(
          en.match(
            /^## .*(Rules in this (simulator|demo)|Conventions used\b|Simplifications\b).*$/gm,
          ),
        ).toBe(null);
        expect(zh.match(/^## .*(採用的規則|採用的約定|示範的規則|演示的簡化).*$/gm)).toBe(null);
        expect(en.match(/^Convention used in this course/gm)).toBe(null);
        expect(zh.match(/^本課程採用的慣例/gm)).toBe(null);
        const tipTitles = (md: string) =>
          [...md.matchAll(/<Note\b[^>]*\bkind="tip"[^>]*\btitle="([^"]*)"/g)].map((m) => m[1]);
        expect(tipTitles(en).filter((t) => t !== 'Try this')).toEqual([]);
        expect(tipTitles(zh).filter((t) => t !== '動手試試')).toEqual([]);
      });

      it('zh-TW content and data files have no Simplified Chinese', () => {
        const zh =
          (mdxRaw[`${l.dir}/content.zh-TW.mdx`] ?? '') +
          '\n' +
          (mdxRaw[`${l.dir}/conventions.zh-TW.mdx`] ?? '');
        const badMdx = zh.split('\n').filter((line) => SIMPLIFIED_RE.test(line));
        expect(badMdx).toEqual([]);

        for (const file of ['meta', 'presets', 'quiz', 'model', 'code']) {
          const raw = lessonDataRaw[`${l.dir}/${file}.ts`];
          if (!raw) continue;
          const bad = raw.split('\n').filter((line) => SIMPLIFIED_RE.test(line));
          expect(bad, `${l.dir}/${file}.ts`).toEqual([]);
        }
      });

      it('emphasis delimiters satisfy CommonMark flanking rules outside code blocks', () => {
        for (const file of LOCALES.flatMap((loc) => [`content.${loc}`, `conventions.${loc}`])) {
          const md = mdxRaw[`${l.dir}/${file}.mdx`] ?? '';
          let inFence = false;
          const bad: string[] = [];
          for (const line of md.split('\n')) {
            if (/^```/.test(line.trim())) {
              inFence = !inFence;
              continue;
            }
            if (!inFence && hasUnclosableEmphasis(line)) bad.push(line);
          }
          expect(bad, `${l.dir}/${file}.mdx`).toEqual([]);
        }
      });

      it('MDX <LessonLink> and <Term> ids are valid', () => {
        for (const loc of LOCALES.flatMap((x) => [`content.${x}`, `conventions.${x}`])) {
          const raw = mdxRaw[`${l.dir}/${loc}.mdx`] ?? '';
          for (const m of raw.matchAll(/<LessonLink\b[^>]*\bid=["']([^"']+)["']/g)) {
            const target = m[1]!;
            expect(
              LESSONS.some((x) => x.meta.id === target) || PLANNED_LESSON_IDS.has(target),
              `unknown LessonLink id "${target}" in ${l.dir}/${loc}.mdx`,
            ).toBe(true);
          }
          for (const m of raw.matchAll(/<Term\b[^>]*\bid=["']([^"']+)["']/g)) {
            const term = m[1]!;
            expect(term in GLOSSARY, `unknown Term id "${term}" in ${l.dir}/${loc}.mdx`).toBe(true);
          }
        }
      });

      it('has at least 2 presets', () => {
        const mod = presetModules[`${l.dir}/presets.ts`];
        expect(mod, 'missing presets.ts').toBeDefined();
        expect(mod?.PRESETS?.length ?? 0).toBeGreaterThanOrEqual(2);
      });

      it('has 2–5 valid quiz questions in both languages', () => {
        expect(LESSON_FILES.quiz).toContain(`${l.dir}/quiz.ts`);
        const qs = quizModules[`${l.dir}/quiz.ts`]?.default ?? [];
        expect(qs.length).toBeGreaterThanOrEqual(2);
        expect(qs.length).toBeLessThanOrEqual(5);
        for (const q of qs) {
          for (const loc of LOCALES) {
            expect(q.prompt[loc].trim()).not.toBe('');
            expect(q.explanation[loc].trim()).not.toBe('');
          }
          if (q.kind === 'choice') {
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(q.answer).toBeGreaterThanOrEqual(0);
            expect(q.answer).toBeLessThan(q.options.length);
            for (const opt of q.options) {
              for (const loc of LOCALES) expect(opt[loc].trim()).not.toBe('');
            }
          } else {
            expect(Number.isFinite(q.answer)).toBe(true);
          }
        }
      });

      it('has engine tests unless it is an explorer', () => {
        if (l.meta.type !== 'explorer') expect(engineTests).toContain(`${l.dir}/engine.test.ts`);
      });

      it('prerequisites point at built or planned lessons', () => {
        for (const p of l.meta.prerequisites) {
          expect(LESSONS.some((x) => x.meta.id === p) || PLANNED_LESSON_IDS.has(p), p).toBe(true);
        }
      });

      it('lesson strings match across languages', () => {
        const s = stringModules[`${l.dir}/strings.ts`]?.strings;
        if (!s) return;
        // Same base keys and placeholders; a `.one` singular variant may exist in en only.
        expect(stringTableProblems(s.en!, s['zh-TW']!)).toEqual([]);
        // English strings never contain CJK text (a zh-TW terminology pass once leaked into `en`)
        for (const [k, v] of Object.entries(s.en!))
          expect(/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(v), `${k}: ${v}`).toBe(false);
        for (const [k, v] of Object.entries(s['zh-TW']!))
          expect(SIMPLIFIED_RE.test(v), `${k}: ${v}`).toBe(false);
      });
    });
  }
});

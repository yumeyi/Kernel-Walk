import type { ComponentType } from 'react';
import type { Locale } from '@/i18n/locales';
import { PLANNED_CHAPTER_LESSONS, plannedPosition } from './catalog';
import { CHAPTERS, type ChapterInfo } from './parts';
import type { LessonMeta, QuizQuestion } from './types';

// Lessons live at ./<chapter-id>/<lesson-id>/. Templates are excluded.
const metaModules = import.meta.glob<{ default: LessonMeta }>(
  ['./*/*/meta.ts', '!./_templates/**'],
  { eager: true },
);
const lessonModules = import.meta.glob<{ default: ComponentType }>([
  './*/*/Lesson.tsx',
  '!./_templates/**',
]);
const contentModules = import.meta.glob<{ default: ComponentType<{ components?: object }> }>([
  './*/*/content.*.mdx',
  '!./_templates/**',
]);
// Optional rules of the lesson's model, shown in a side tab next to the simulator.
const conventionsModules = import.meta.glob<{ default: ComponentType<{ components?: object }> }>([
  './*/*/conventions.*.mdx',
  '!./_templates/**',
]);
const quizModules = import.meta.glob<{ default: QuizQuestion[] }>([
  './*/*/quiz.ts',
  '!./_templates/**',
]);

export interface LessonEntry {
  meta: LessonMeta;
  chapter: ChapterInfo;
  /** e.g. "8.2" — derived from chapter order and lesson order. */
  number: string;
  dir: string;
  loadLesson: () => Promise<{ default: ComponentType }>;
  loadContent: (locale: Locale) => Promise<{ default: ComponentType<{ components?: object }> }>;
  /** Present when the lesson has `conventions.<locale>.mdx` (both locales). */
  loadConventions?: (
    locale: Locale,
  ) => Promise<{ default: ComponentType<{ components?: object }> }>;
  loadQuiz: () => Promise<{ default: QuizQuestion[] }>;
}

function build(): LessonEntry[] {
  const entries: LessonEntry[] = [];
  for (const [path, mod] of Object.entries(metaModules)) {
    const dir = path.replace(/\/meta\.ts$/, '');
    const meta = mod.default;
    const chapter = CHAPTERS.find((c) => c.id === meta.chapter);
    if (!chapter) throw new Error(`Lesson ${meta.id}: unknown chapter "${meta.chapter}"`);
    if (dir !== `./${meta.chapter}/${meta.id}`) {
      throw new Error(`Lesson ${meta.id} must live in ./${meta.chapter}/${meta.id}, found ${dir}`);
    }
    const lesson = lessonModules[`${dir}/Lesson.tsx`];
    const quiz = quizModules[`${dir}/quiz.ts`];
    if (!lesson) throw new Error(`Lesson ${meta.id}: missing Lesson.tsx`);
    const hasConventions = Object.keys(conventionsModules).some((k) =>
      k.startsWith(`${dir}/conventions.`),
    );
    entries.push({
      meta,
      chapter,
      number: '',
      dir,
      loadLesson: lesson,
      loadContent: (locale) => {
        const load = contentModules[`${dir}/content.${locale}.mdx`];
        if (!load) throw new Error(`Lesson ${meta.id}: missing content.${locale}.mdx`);
        return load();
      },
      loadConventions: hasConventions
        ? (locale) => {
            const load = conventionsModules[`${dir}/conventions.${locale}.mdx`];
            if (!load) throw new Error(`Lesson ${meta.id}: missing conventions.${locale}.mdx`);
            return load();
          }
        : undefined,
      loadQuiz: quiz ?? (async () => ({ default: [] })),
    });
  }
  entries.sort(
    (a, b) =>
      a.chapter.number - b.chapter.number ||
      a.meta.order - b.meta.order ||
      a.meta.id.localeCompare(b.meta.id),
  );
  const extraPerChapter = new Map<string, number>();
  for (const e of entries) {
    const pos = plannedPosition(e.chapter.id, e.meta.id);
    if (pos !== null) {
      e.number = `${e.chapter.number}.${pos}`;
    } else {
      const base = PLANNED_CHAPTER_LESSONS[e.chapter.id].length;
      const extra = (extraPerChapter.get(e.chapter.id) ?? 0) + 1;
      extraPerChapter.set(e.chapter.id, extra);
      e.number = `${e.chapter.number}.${base + extra}`;
    }
  }
  return entries;
}

export const LESSONS: readonly LessonEntry[] = build();

export function findLesson(chapterId: string | undefined, lessonId: string | undefined) {
  return LESSONS.find((l) => l.chapter.id === chapterId && l.meta.id === lessonId);
}

export function lessonById(id: string) {
  return LESSONS.find((l) => l.meta.id === id);
}

export function lessonsInChapter(chapterId: string) {
  return LESSONS.filter((l) => l.chapter.id === chapterId);
}

export function lessonPath(locale: Locale, entry: LessonEntry) {
  return `/${locale}/${entry.chapter.id}/${entry.meta.id}`;
}

/** Raw file lists, exported for the integrity test. */
export const LESSON_FILES = {
  meta: Object.keys(metaModules),
  content: Object.keys(contentModules),
  quiz: Object.keys(quizModules),
  lesson: Object.keys(lessonModules),
};

import type { ComponentType } from 'react';
import type { Localized } from '@/i18n/locales';
import type { ChapterId } from './parts';

export type LessonType = 'sim' | 'step' | 'explorer' | 'calc';
export type LessonLevel = 1 | 2 | 3;

export interface LessonMeta {
  /** Stable kebab-case id; it is part of the URL. */
  id: string;
  chapter: ChapterId;
  /** Position inside the chapter; displayed numbers are derived from it. */
  order: number;
  type: LessonType;
  level: LessonLevel;
  title: Localized;
  /** One sentence for overview cards. */
  summary: Localized;
  tags: string[];
  /** Lesson ids to read first. */
  prerequisites: string[];
  /** Textbook chapters or official documentation. */
  references: string[];
}

/** Lesson URL parameters (e.g. `{ preset: 'sjf' }`) that load this question's data into the simulator. */
export type QuizTryIt = Readonly<Record<string, string>>;

export type QuizQuestion = (
  | {
      kind: 'choice';
      prompt: Localized;
      options: Localized[];
      answer: number;
      explanation: Localized;
    }
  | {
      kind: 'number';
      prompt: Localized;
      answer: number;
      /** Accepted absolute error. */
      tolerance?: number;
      /** Optional unit label shown next to the input box: a symbol ("ms", "%") or words to translate. */
      unit?: string | Localized;
      explanation: Localized;
    }
) & { tryIt?: QuizTryIt };

export type LessonComponent = ComponentType;

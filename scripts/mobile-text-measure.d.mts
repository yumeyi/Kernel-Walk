import type { Page } from '@playwright/test';

export interface StageOverflow {
  el: string;
  by: number;
  inScrollArea: boolean;
}

export interface StageMeasure {
  minText: number | null;
  smallest: string;
  overflows: StageOverflow[];
  pageOverflow: boolean;
}

export const MIN_TEXT_PX: number;
export function lessonPaths(root?: string): string[];
export function measureStage(): StageMeasure | null;
export function openLesson(
  page: Page,
  baseURL: string,
  locale: string,
  path: string,
): Promise<void>;
export function measureFirstLast(
  page: Page,
): Promise<{ first: StageMeasure | null; last: StageMeasure | null }>;

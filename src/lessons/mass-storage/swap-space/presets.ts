import type { Localized } from '@/i18n/locales';
import type { Mode } from './model';

/** Guided questions: each switches the view and selects the box that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  mode: Mode;
  select: string;
}

export const PRESETS: Tour[] = [
  {
    id: 'partition-vs-file',
    question: {
      en: 'Why do some systems prefer a swap partition and others a swap file?',
      'zh-TW': '為什麼有些系統偏好交換分割區，有些偏好交換檔？',
    },
    mode: 'where',
    select: 'w-file',
  },
  {
    id: 'shared-slot',
    question: {
      en: 'A swapped-out page is shared after fork(). When can its slot be reused?',
      'zh-TW': 'fork() 之後，被換出的 page 是共享的。它的槽什麼時候可以重用？',
    },
    mode: 'map',
    select: 'm-fork',
  },
  {
    id: 'where-pte',
    question: {
      en: 'How does a page fault find a page that was swapped out?',
      'zh-TW': 'Page fault 要怎麼找到被換出的 page？',
    },
    mode: 'map',
    select: 'm-pte',
  },
  {
    id: 'code-pages',
    question: {
      en: 'Why are a program’s unmodified code pages not written to swap?',
      'zh-TW': '為什麼程式沒被修改的程式碼 page 不會被寫到交換空間？',
    },
    mode: 'when',
    select: 'p-file',
  },
  {
    id: 'no-swap',
    question: {
      en: 'What can the system not do if there is no swap space at all?',
      'zh-TW': '完全沒有交換空間時，系統做不到什麼？',
    },
    mode: 'when',
    select: 'p-anon',
  },
];

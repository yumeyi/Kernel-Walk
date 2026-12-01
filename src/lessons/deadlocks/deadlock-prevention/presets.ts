import type { Localized } from '@/i18n/locales';
import type { View } from './model';

/** Guided questions: each one selects the view and the item that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  view: View;
  /** A condition id (conditions view) or a case id (order view). */
  select: string;
  /** Order view only: whether the global order is applied. */
  ordered?: boolean;
}

export const PRESETS: Tour[] = [
  {
    id: 'practical',
    question: {
      en: 'Which of the four conditions do real programs usually break, and why that one?',
      'zh-TW': '真實的程式通常打破四個條件中的哪一個？為什麼是它？',
    },
    view: 'conditions',
    select: 'circular',
  },
  {
    id: 'starve',
    question: {
      en: 'What goes wrong if every process must request all its resources at once?',
      'zh-TW': '如果每個行程都必須一次要求所有資源，會出什麼問題？',
    },
    view: 'conditions',
    select: 'holdWait',
  },
  {
    id: 'ring',
    question: {
      en: 'Three locks, three threads, and no two of them disagree. Is there still a cycle?',
      'zh-TW': '三把鎖、三個執行緒，任兩個都不矛盾。還會有環嗎？',
    },
    view: 'order',
    select: 'ring',
  },
  {
    id: 'fixed',
    question: {
      en: 'Apply one global order to the opposite-order case. What happens to the cycle?',
      'zh-TW': '對相反順序的案例套用一個全域順序，環會變成怎樣？',
    },
    view: 'order',
    select: 'abba',
    ordered: true,
  },
];

import type { Localized } from '@/i18n/locales';
import type { View } from './model';

/** Guided questions: each one selects the view and the item that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  view: View;
  select: string;
}

export const PRESETS: Tour[] = [
  {
    id: 'where',
    question: {
      en: 'Which part of the loop may take arbitrarily long without hurting anybody else?',
      'zh-TW': '迴圈的哪一部分，可以花任意久而不影響別人？',
    },
    view: 'structure',
    select: 'remainder',
  },
  {
    id: 'idle',
    question: {
      en: 'A process sits idle forever, and the other one can never enter again. Which requirement is broken?',
      'zh-TW': '某個行程永遠閒置，而另一個行程再也進不去。哪一項要求被破壞了？',
    },
    view: 'requirements',
    select: 'progress',
  },
  {
    id: 'turn',
    question: {
      en: 'What exactly is wrong with strict alternation?',
      'zh-TW': '嚴格輪替到底錯在哪裡？',
    },
    view: 'requirements',
    select: 'turn',
  },
  {
    id: 'smp',
    question: {
      en: 'Why is disabling interrupts not enough on a multicore machine?',
      'zh-TW': '為什麼在多核心機器上，關閉中斷是不夠的？',
    },
    view: 'interrupts',
    select: 'smp',
  },
];

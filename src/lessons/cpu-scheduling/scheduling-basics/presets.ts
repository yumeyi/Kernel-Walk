import type { Localized } from '@/i18n/locales';
import type { View } from './model';

/** Guided questions: each sets the view and selects the item that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  view: View;
  select: string;
  /** Only used by the decisions view. */
  preemptive?: boolean;
}

export const PRESETS: Tour[] = [
  {
    id: 'editor',
    question: {
      en: 'Both an editor and a video encoder are ready. Whom should the scheduler favor?',
      'zh-TW': '文字編輯器和影片編碼器同時就緒，排程器該優先照顧誰？',
    },
    view: 'bursts',
    select: 'io-bound',
  },
  {
    id: 'hog',
    question: {
      en: 'A process never waits for I/O. What takes the CPU away from it?',
      'zh-TW': '某個行程從不等待 I/O，是什麼把 CPU 從它手上收回？',
    },
    view: 'decisions',
    select: 'timeout',
    preemptive: true,
  },
  {
    id: 'nonpreemptive',
    question: {
      en: 'Without preemption, when does a just-woken process get the CPU?',
      'zh-TW': '沒有搶占時，剛被喚醒的行程什麼時候才拿得到 CPU？',
    },
    view: 'decisions',
    select: 'wake',
    preemptive: false,
  },
  {
    id: 'response',
    question: {
      en: 'How long did the process wait before it ran for the first time?',
      'zh-TW': '這個行程等了多久才第一次執行？',
    },
    view: 'metrics',
    select: 'response',
  },
  {
    id: 'latency',
    question: {
      en: 'Is the time spent switching processes useful work?',
      'zh-TW': '切換行程所花的時間算是有用的工作嗎？',
    },
    view: 'metrics',
    select: 'dispatch',
  },
];

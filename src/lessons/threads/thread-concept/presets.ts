import type { Localized } from '@/i18n/locales';
import type { RegionId, ViewMode } from './model';

/** Guided questions: each one sets the view and selects the answering region. */
export interface Tour {
  id: string;
  question: Localized;
  mode: ViewMode;
  select: RegionId;
}

export const PRESETS: Tour[] = [
  {
    id: 'counter',
    question: {
      en: 'Three threads run counter++. How many counters are there?',
      'zh-TW': '三個執行緒都執行 counter++，總共有幾個 counter？',
    },
    mode: 'multi',
    select: 'data',
  },
  {
    id: 'local',
    question: {
      en: 'Can two threads overwrite each other’s local variable id?',
      'zh-TW': '兩個執行緒會互相覆寫對方的區域變數 id 嗎？',
    },
    mode: 'multi',
    select: 'stack',
  },
  {
    id: 'fork',
    question: {
      en: 'After fork(), does the parent see the child’s writes to counter?',
      'zh-TW': 'fork() 之後，父行程看得到子行程對 counter 的寫入嗎？',
    },
    mode: 'processes',
    select: 'data',
  },
  {
    id: 'errno',
    question: {
      en: 'Why doesn’t one thread’s failed call overwrite another thread’s errno?',
      'zh-TW': '為什麼一個執行緒呼叫失敗，不會覆寫另一個執行緒的 errno？',
    },
    mode: 'multi',
    select: 'tls',
  },
  {
    id: 'close',
    question: {
      en: 'One thread calls close(1). Can the others still print?',
      'zh-TW': '某個執行緒呼叫 close(1)，其他執行緒還能輸出嗎？',
    },
    mode: 'multi',
    select: 'files',
  },
];

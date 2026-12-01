import type { Localized } from '@/i18n/locales';
import type { BoxId, Mode } from './model';

/** Guided questions: each sets the mode (and load address) and selects the box that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  mode: Mode;
  base: number;
  select: BoxId;
}

export const PRESETS: Tour[] = [
  {
    id: 'absolute',
    question: {
      en: 'Why does absolute code break when the program is loaded at another address?',
      'zh-TW': '為什麼絕對位址的程式碼換個位址載入就壞了？',
    },
    mode: 'compile',
    base: 2000,
    select: 'cpu',
  },
  {
    id: 'loader',
    question: {
      en: 'What does the loader change while it copies a relocatable program into memory?',
      'zh-TW': '載入器把可重定位的程式複製進記憶體時，改了什麼？',
    },
    mode: 'load',
    base: 2000,
    select: 'memory',
  },
  {
    id: 'move',
    question: {
      en: 'Why can the OS move a process only with execution-time binding?',
      'zh-TW': '為什麼只有執行時期綁定才能在行程執行中搬移它？',
    },
    mode: 'exec',
    base: 2000,
    select: 'cpu',
  },
  {
    id: 'same-source',
    question: {
      en: 'Do load-time and execution-time binding need different source code?',
      'zh-TW': '載入時期與執行時期綁定需要不同的原始碼嗎？',
    },
    mode: 'exec',
    base: 1000,
    select: 'source',
  },
];

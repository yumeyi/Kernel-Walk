import type { Localized } from '@/i18n/locales';
import type { Mode } from './model';

/** Guided questions: each one switches the system and selects the box that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  mode: Mode;
  select: string;
}

export const PRESETS: Tour[] = [
  {
    id: 'free-low',
    question: {
      en: 'Linux shows almost no free memory. Is the system in trouble?',
      'zh-TW': 'Linux 顯示幾乎沒有空閒記憶體，系統有問題嗎？',
    },
    mode: 'linux',
    select: 'l-free',
  },
  {
    id: 'scan',
    question: {
      en: 'Why does reading a huge file once not flush everything else out of memory?',
      'zh-TW': '為什麼把一個很大的檔案讀一遍，不會把記憶體中其他東西都擠出去？',
    },
    mode: 'linux',
    select: 'l-inactive',
  },
  {
    id: 'background',
    question: {
      en: 'Who frees memory before a process actually has to wait?',
      'zh-TW': '誰會在行程真的需要等待之前就先釋放記憶體？',
    },
    mode: 'linux',
    select: 'l-kswapd',
  },
  {
    id: 'soft-fault',
    question: {
      en: 'A trimmed page is touched again. Does Windows go to disk?',
      'zh-TW': '被修剪的 page 又被碰到了，Windows 會去讀磁碟嗎？',
    },
    mode: 'windows',
    select: 'w-standby',
  },
  {
    id: 'zeroing',
    question: {
      en: 'Why does Windows keep a list of pages that are already zeroed?',
      'zh-TW': '為什麼 Windows 要維護一個已經清零的 page 串列？',
    },
    mode: 'windows',
    select: 'w-zero',
  },
  {
    id: 'compress',
    question: {
      en: 'Why compress a page in RAM instead of writing it to disk?',
      'zh-TW': '為什麼要在 RAM 中壓縮 page，而不是直接寫到磁碟？',
    },
    mode: 'compress',
    select: 'c-store',
  },
];

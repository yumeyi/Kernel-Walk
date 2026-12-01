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
    id: 'two-formats',
    question: {
      en: 'What are the two kinds of formatting, and who does each?',
      'zh-TW': '格式化有哪兩種？分別由誰做？',
    },
    mode: 'layout',
    select: 'a-low',
  },
  {
    id: 'big-disk',
    question: {
      en: 'Why can a disk with an MBR partition table not use more than 2 TiB?',
      'zh-TW': '為什麼使用 MBR 分割區表的磁碟，用不了超過 2 TiB？',
    },
    mode: 'layout',
    select: 'a-ptable',
  },
  {
    id: 'mbr-limits',
    question: {
      en: 'What fits in the 512-byte MBR, and why can its boot code not read a file?',
      'zh-TW': '512 位元組的 MBR 裡放了什麼？為什麼它的開機程式碼讀不了檔案？',
    },
    mode: 'boot',
    select: 'b-block',
  },
  {
    id: 'uefi-file',
    question: {
      en: 'How does UEFI find the boot loader on a GPT disk?',
      'zh-TW': 'UEFI 如何在 GPT 磁碟上找到開機載入程式？',
    },
    mode: 'boot',
    select: 'b-esp',
  },
  {
    id: 'sparing',
    question: {
      en: 'A sector fails. Why can the file system keep using the same block number?',
      'zh-TW': '某個磁區壞了，為什麼檔案系統還能繼續使用同一個區塊編號？',
    },
    mode: 'badblock',
    select: 'k-sparing',
  },
];

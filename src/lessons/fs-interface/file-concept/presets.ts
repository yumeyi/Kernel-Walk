import type { Localized } from '@/i18n/locales';
import type { FieldId, SampleId } from './model';

/** Guided questions: each one picks a file and selects the attribute that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  sample: SampleId;
  select: FieldId;
}

export const PRESETS: Tour[] = [
  {
    id: 'rename',
    question: {
      en: 'I rename report.txt. Which attributes change?',
      'zh-TW': '我把 report.txt 改名，哪些屬性會改變？',
    },
    sample: 'regular',
    select: 'name',
  },
  {
    id: 'extension',
    question: {
      en: 'How does the kernel know a file is a directory and not a text file?',
      'zh-TW': '核心怎麼知道某個檔案是目錄而不是文字檔？',
    },
    sample: 'directory',
    select: 'type',
  },
  {
    id: 'size',
    question: {
      en: 'Why is the size 5321 bytes but 8 KiB allocated?',
      'zh-TW': '為什麼大小是 5321 位元組，卻配置了 8 KiB？',
    },
    sample: 'regular',
    select: 'size',
  },
  {
    id: 'symlink-size',
    question: {
      en: 'Why is a symbolic link only 10 bytes long?',
      'zh-TW': '為什麼符號連結只有 10 位元組？',
    },
    sample: 'symlink',
    select: 'size',
  },
  {
    id: 'device',
    question: {
      en: 'The disk is hundreds of GB — why does its file have size 0?',
      'zh-TW': '磁碟有幾百 GB，為什麼它的檔案大小是 0？',
    },
    sample: 'device',
    select: 'size',
  },
  {
    id: 'dir-links',
    question: {
      en: 'Why does an almost empty directory have a link count of 3?',
      'zh-TW': '為什麼幾乎是空的目錄，連結數卻是 3？',
    },
    sample: 'directory',
    select: 'links',
  },
];

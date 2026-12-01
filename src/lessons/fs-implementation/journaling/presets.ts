import type { Localized } from '@/i18n/locales';
import type { Mode } from './engine';

export const PRESETS: { id: string; label: Localized; mode: Mode; crash: number }[] = [
  {
    id: 'none-dangling',
    label: {
      en: 'No journal: crash after the inode write',
      'zh-TW': '沒有日誌：在寫完 inode 之後當機',
    },
    mode: 'none',
    crash: 1,
  },
  {
    id: 'none-garbage',
    label: {
      en: 'No journal: metadata done, data not — fsck is blind',
      'zh-TW': '沒有日誌：metadata 寫完、資料沒寫，fsck 看不出來',
    },
    mode: 'none',
    crash: 2,
  },
  {
    id: 'journal-early',
    label: { en: 'Journal: crash before the commit record', 'zh-TW': '日誌：在提交記錄之前當機' },
    mode: 'journal',
    crash: 4,
  },
  {
    id: 'journal-late',
    label: {
      en: 'Journal: crash after commit, during checkpoint',
      'zh-TW': '日誌：提交之後、檢查點期間當機',
    },
    mode: 'journal',
    crash: 6,
  },
  {
    id: 'ordered-commit',
    label: {
      en: 'Ordered: crash right after the commit — the data is already home',
      'zh-TW': '有序模式：提交後立刻當機，資料早已寫好',
    },
    mode: 'ordered',
    crash: 5,
  },
  {
    id: 'writeback-commit',
    label: {
      en: 'Writeback: crash right after the commit — old data shows through',
      'zh-TW': '寫回模式：提交後立刻當機，露出舊資料',
    },
    mode: 'writeback',
    crash: 4,
  },
  {
    id: 'journal-ok',
    label: { en: 'Journal: no crash', 'zh-TW': '日誌：沒有當機' },
    mode: 'journal',
    crash: 9,
  },
];

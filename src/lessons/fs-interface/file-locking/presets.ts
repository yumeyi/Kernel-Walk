import type { Localized } from '@/i18n/locales';
import type { Action, Mode } from './engine';

export const PRESETS: { id: string; label: Localized; mode: Mode; actions: Action[] }[] = [
  {
    id: 'readers',
    label: {
      en: 'Two readers share, a writer must wait',
      'zh-TW': '兩個讀者共享，寫者必須等待',
    },
    mode: 'advisory',
    actions: [
      { kind: 'lock', proc: 0, lock: 'shared' },
      { kind: 'lock', proc: 1, lock: 'shared' },
      { kind: 'lock', proc: 2, lock: 'exclusive' },
      { kind: 'unlock', proc: 0 },
      { kind: 'unlock', proc: 1 },
    ],
  },
  {
    id: 'uncooperative',
    label: {
      en: 'Advisory: a process that skips locking tears the file',
      'zh-TW': '建議式：不加鎖的行程會把檔案寫壞',
    },
    mode: 'advisory',
    actions: [
      { kind: 'lock', proc: 0, lock: 'exclusive' },
      { kind: 'read', proc: 1 },
      { kind: 'write', proc: 1 },
    ],
  },
  {
    id: 'mandatory',
    label: {
      en: 'Mandatory: the kernel refuses the same accesses',
      'zh-TW': '強制式：核心拒絕同樣的存取',
    },
    mode: 'mandatory',
    actions: [
      { kind: 'lock', proc: 0, lock: 'exclusive' },
      { kind: 'read', proc: 1 },
      { kind: 'write', proc: 1 },
      { kind: 'unlock', proc: 0 },
      { kind: 'write', proc: 1 },
    ],
  },
  {
    id: 'empty',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    mode: 'advisory',
    actions: [],
  },
];

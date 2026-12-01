import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'two-opens',
    label: {
      en: 'Open the same file twice (independent offsets)',
      'zh-TW': '同一個檔案開兩次（位移量各自獨立）',
    },
    actions: [
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'read', proc: 0, fd: 4 },
    ],
  },
  {
    id: 'dup',
    label: { en: 'dup() shares the offset', 'zh-TW': 'dup() 共用位移量' },
    actions: [
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'dup', proc: 0, fd: 3 },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'read', proc: 0, fd: 4 },
      { kind: 'close', proc: 0, fd: 3 },
      { kind: 'close', proc: 0, fd: 4 },
    ],
  },
  {
    id: 'fork',
    label: {
      en: 'fork(): parent and child share an offset',
      'zh-TW': 'fork()：父子行程共用位移量',
    },
    actions: [
      { kind: 'open', proc: 0, file: 'notes' },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'fork', proc: 0 },
      { kind: 'read', proc: 1, fd: 3 },
      { kind: 'read', proc: 0, fd: 3 },
      { kind: 'close', proc: 1, fd: 3 },
      { kind: 'close', proc: 0, fd: 3 },
    ],
  },
  {
    id: 'empty',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    actions: [],
  },
];

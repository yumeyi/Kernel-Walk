import type { Localized } from '@/i18n/locales';
import type { Action, Mode } from './engine';

const a = (kind: Action['kind'], user: 'A' | 'B'): Action => ({ kind, user });

export const PRESETS: { id: string; label: Localized; mode: Mode; actions: Action[] }[] = [
  {
    id: 'unix',
    label: { en: 'UNIX: B sees A’s write immediately', 'zh-TW': 'UNIX：B 立刻看到 A 的寫入' },
    mode: 'unix',
    actions: [
      a('open', 'A'),
      a('open', 'B'),
      a('write', 'A'),
      a('read', 'B'),
      a('close', 'A'),
      a('close', 'B'),
    ],
  },
  {
    id: 'session',
    label: {
      en: 'Session: B sees nothing until reopening',
      'zh-TW': 'Session：B 要重新開啟才看得到',
    },
    mode: 'session',
    actions: [
      a('open', 'A'),
      a('open', 'B'),
      a('write', 'A'),
      a('read', 'B'),
      a('close', 'A'),
      a('read', 'B'),
      a('close', 'B'),
      a('open', 'B'),
      a('read', 'B'),
    ],
  },
  {
    id: 'lost-update',
    label: {
      en: 'Session: last close wins (lost update)',
      'zh-TW': 'Session：最後關閉者獲勝（更新遺失）',
    },
    mode: 'session',
    actions: [
      a('open', 'A'),
      a('open', 'B'),
      a('write', 'A'),
      a('write', 'B'),
      a('close', 'A'),
      a('close', 'B'),
    ],
  },
  {
    id: 'immutable',
    label: {
      en: 'Immutable: readers keep a stable snapshot',
      'zh-TW': '不可變：讀者保有穩定的快照',
    },
    mode: 'immutable',
    actions: [
      a('open', 'B'),
      a('open', 'A'),
      a('write', 'A'),
      a('read', 'B'),
      a('close', 'A'),
      a('close', 'B'),
      a('open', 'B'),
      a('read', 'B'),
    ],
  },
  {
    id: 'empty',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    mode: 'unix',
    actions: [],
  },
];

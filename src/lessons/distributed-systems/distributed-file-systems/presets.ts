import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

const o = (client: 'A' | 'B'): Action => ({ kind: 'open', client });
const r = (client: 'A' | 'B'): Action => ({ kind: 'read', client });
const w = (client: 'A' | 'B'): Action => ({ kind: 'write', client });
const c = (client: 'A' | 'B'): Action => ({ kind: 'close', client });
const tick: Action = { kind: 'tick' };

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'stale',
    label: {
      en: 'B reads while A writes: how stale can it get?',
      'zh-TW': 'A 寫入時 B 在讀：會過時到什麼程度？',
    },
    actions: [o('A'), o('B'), r('B'), w('A'), c('A'), r('B'), tick, tick, tick, tick, r('B')],
  },
  {
    id: 'reopen',
    label: {
      en: 'B closes and reopens: when is the new version visible?',
      'zh-TW': 'B 關閉後重新開啟：何時看得到新版本？',
    },
    actions: [o('B'), r('B'), c('B'), o('A'), w('A'), c('A'), o('B'), r('B')],
  },
  {
    id: 'reads',
    label: {
      en: 'Many reads, no writers: how many messages?',
      'zh-TW': '很多次讀取、沒有人寫入：要多少訊息？',
    },
    actions: [
      o('A'),
      r('A'),
      r('A'),
      tick,
      r('A'),
      tick,
      tick,
      tick,
      r('A'),
      c('A'),
      o('A'),
      r('A'),
      c('A'),
    ],
  },
];

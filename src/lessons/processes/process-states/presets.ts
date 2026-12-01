import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

const a = (event: Action['event'], proc: number): Action => ({ event, proc });

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'lifecycle',
    label: {
      en: 'A normal life: admit → run → I/O → run → exit',
      'zh-TW': '一般的一生：admit → 執行 → I/O → 執行 → exit',
    },
    actions: [
      a('admit', 0),
      a('dispatch', 0),
      a('ioWait', 0),
      a('ioDone', 0),
      a('dispatch', 0),
      a('exit', 0),
    ],
  },
  {
    id: 'sharing',
    label: { en: 'Two processes share the CPU', 'zh-TW': '兩個行程共用 CPU' },
    actions: [
      a('admit', 0),
      a('admit', 1),
      a('dispatch', 0),
      a('dispatch', 1),
      a('interrupt', 0),
      a('dispatch', 1),
      a('ioWait', 1),
      a('dispatch', 0),
    ],
  },
  {
    id: 'suspend',
    label: {
      en: 'Swapping out a waiting process (suspended states)',
      'zh-TW': '把等待中的行程換出（暫停狀態）',
    },
    actions: [
      a('admit', 0),
      a('dispatch', 0),
      a('ioWait', 0),
      a('swapOut', 0),
      a('ioDone', 0),
      a('swapIn', 0),
      a('dispatch', 0),
    ],
  },
  {
    id: 'illegal',
    label: { en: 'Illegal moves are refused', 'zh-TW': '非法的操作會被拒絕' },
    actions: [
      a('dispatch', 0),
      a('admit', 0),
      a('ioDone', 0),
      a('dispatch', 0),
      a('admit', 1),
      a('dispatch', 1),
      a('swapOut', 0),
      a('exit', 1),
    ],
  },
  { id: 'empty', label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' }, actions: [] },
];

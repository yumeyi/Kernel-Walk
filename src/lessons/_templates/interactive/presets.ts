import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'up-down',
    label: { en: 'Increment twice, decrement once', 'zh-TW': '加二減一' },
    actions: [{ kind: 'inc' }, { kind: 'inc' }, { kind: 'dec' }],
  },
  {
    id: 'empty',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    actions: [],
  },
];

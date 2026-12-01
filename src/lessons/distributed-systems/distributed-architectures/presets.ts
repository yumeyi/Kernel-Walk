import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'one',
    label: {
      en: 'The first node fails, then is repaired',
      'zh-TW': '第一個節點失效，之後修復',
    },
    actions: [
      { kind: 'fail', node: 0 },
      { kind: 'tick' },
      { kind: 'tick' },
      { kind: 'tick' },
      { kind: 'repair', node: 0 },
    ],
  },
  {
    id: 'two',
    label: {
      en: 'Two nodes fail, one after the other',
      'zh-TW': '兩個節點先後失效',
    },
    actions: [
      { kind: 'fail', node: 0 },
      { kind: 'tick' },
      { kind: 'tick' },
      { kind: 'fail', node: 1 },
      { kind: 'tick' },
      { kind: 'tick' },
    ],
  },
  {
    id: 'standby',
    label: {
      en: 'The second node fails first, then the first one',
      'zh-TW': '第二個節點先失效，然後是第一個',
    },
    actions: [
      { kind: 'fail', node: 1 },
      { kind: 'tick' },
      { kind: 'fail', node: 0 },
      { kind: 'tick' },
      { kind: 'tick' },
      { kind: 'repair', node: 1 },
    ],
  },
];

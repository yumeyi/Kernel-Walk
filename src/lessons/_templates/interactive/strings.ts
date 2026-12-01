import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init': 'Start with counter = 0.',
    'step.inc': 'Increment: counter = {v}.',
    'step.dec': 'Decrement: counter = {v}.',
    'act.inc': '+1',
    'act.dec': '−1',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
  },
  'zh-TW': {
    'step.init': '初始狀態 counter = 0。',
    'step.inc': '加一：counter = {v}。',
    'step.dec': '減一：counter = {v}。',
    'act.inc': '+1',
    'act.dec': '−1',
    'act.undo': '復原',
    'act.clear': '清除',
  },
});

export type StringKey = keyof (typeof strings)['en'];

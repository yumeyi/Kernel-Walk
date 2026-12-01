import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: { 'step.start': 'Start with sum = 0.', 'step.add': 'Add {v}: sum = {sum}.' },
  'zh-TW': { 'step.start': '一開始 sum = 0。', 'step.add': '加上 {v}：sum = {sum}。' },
});

export type StringKey = keyof (typeof strings)['en'];

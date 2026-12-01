import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.split': 'Mechanism vs policy',
    'group.principles': 'Design principles',
    'diagram.label':
      'Protection mechanisms and policies, and the principles that guide them. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.what': 'What it is',
    'detail.example': 'Example',
    'detail.note': 'Keep in mind',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.split': '機制與政策',
    'group.principles': '設計原則',
    'diagram.label': '保護的機制與政策，以及指引它們的設計原則。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.what': '是什麼',
    'detail.example': '範例',
    'detail.note': '要注意',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

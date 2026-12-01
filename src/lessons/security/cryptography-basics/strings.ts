import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.tools': 'Building blocks',
    'group.trust': 'Establishing trust',
    'diagram.label':
      'Cryptographic building blocks and how trust in keys is established. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.what': 'What it does',
    'detail.example': 'In practice',
    'detail.pitfall': 'Pitfall',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.tools': '基本元件',
    'group.trust': '建立信任',
    'diagram.label': '密碼學的基本元件，以及如何建立對金鑰的信任。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.what': '它做什麼',
    'detail.example': '實際應用',
    'detail.pitfall': '常見陷阱',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

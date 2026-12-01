import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.types': 'Hypervisor types',
    'group.benefits': 'Why virtualize',
    'diagram.label': 'Hypervisor types and the benefits of virtual machines. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.how': 'How it works',
    'detail.examples': 'Examples',
    'detail.tradeoff': 'Trade-off',
    'detail.what': 'What it means',
    'detail.example': 'Example',
    'detail.caution': 'Caution',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.types': 'Hypervisor 的類型',
    'group.benefits': '為什麼要虛擬化',
    'diagram.label': 'Hypervisor 的類型，以及虛擬機器的好處。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.how': '運作方式',
    'detail.examples': '實例',
    'detail.tradeoff': '取捨',
    'detail.what': '意思',
    'detail.example': '範例',
    'detail.caution': '要注意',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

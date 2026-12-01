import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'tab.label': 'View',
    'tab.layers': 'Layers',
    'tab.roles': 'Three roles',
    'diagram.label':
      'Layers between users and hardware, and three roles of an operating system. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.role': 'What it does',
    'detail.example': 'Example',
    'detail.note': 'Keep in mind',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the view and the box that answers it.',
  },
  'zh-TW': {
    'tab.label': '檢視',
    'tab.layers': '分層',
    'tab.roles': '三種角色',
    'diagram.label': '使用者與硬體之間的各層，以及作業系統的三種角色。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.role': '它做什麼',
    'detail.example': '例子',
    'detail.note': '要注意',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會切換檢視並選取能回答它的方塊。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

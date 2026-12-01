import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.network': 'Network operating system',
    'group.distributed': 'Distributed operating system',
    'diagram.label':
      'What a network operating system offers, and what a distributed one adds. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.does': 'What it does',
    'detail.example': 'Example',
    'detail.aware': 'What the user must know',
    'detail.what': 'What it is',
    'detail.how': 'Examples and forms',
    'detail.use': 'Costs and limits',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.network': '網路作業系統',
    'group.distributed': '分散式作業系統',
    'diagram.label': '網路作業系統提供什麼，分散式作業系統又多加了什麼。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.does': '它做什麼',
    'detail.example': '範例',
    'detail.aware': '使用者必須知道什麼',
    'detail.what': '是什麼',
    'detail.how': '例子與形式',
    'detail.use': '代價與限制',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.approaches': 'Four approaches',
    'group.mechanisms': 'How a PV guest cooperates',
    'diagram.label':
      'Approaches to virtualizing the CPU, and the mechanisms paravirtual guests use. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.how': 'How privileged work is handled',
    'detail.example': 'Examples',
    'detail.tradeoff': 'Trade-off',
    'detail.what': 'What it is',
    'detail.why': 'Why it helps',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.approaches': '四種做法',
    'group.mechanisms': '半虛擬化的客體如何配合',
    'diagram.label': '虛擬化 CPU 的各種做法，以及半虛擬化客體使用的機制。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.how': '特權工作如何處理',
    'detail.example': '實例',
    'detail.tradeoff': '取捨',
    'detail.what': '是什麼',
    'detail.why': '為什麼有幫助',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

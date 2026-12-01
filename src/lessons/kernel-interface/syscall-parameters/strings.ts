import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.passing': 'Passing parameters',
    'group.kinds': 'Six kinds of calls',
    'diagram.label':
      'Ways to pass system-call parameters, and categories of system calls. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.how': 'How it works',
    'detail.example': 'Example',
    'detail.tradeoff': 'Trade-off',
    'detail.purpose': 'What these calls do',
    'detail.posix': 'POSIX / Linux examples',
    'detail.win32': 'Win32 examples',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.passing': '傳遞參數',
    'group.kinds': '六類呼叫',
    'diagram.label': '傳遞系統呼叫參數的方式，以及系統呼叫的分類。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.how': '運作方式',
    'detail.example': '範例',
    'detail.tradeoff': '取捨',
    'detail.purpose': '這類呼叫做什麼',
    'detail.posix': 'POSIX／Linux 範例',
    'detail.win32': 'Win32 範例',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

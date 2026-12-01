import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.goals': 'Security goals',
    'group.levels': 'Where threats arise',
    'diagram.label': 'Security goals and the levels at which threats arise. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.what': 'What it means',
    'detail.example': 'Example',
    'detail.defense': 'Typical defense',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.goals': '安全目標',
    'group.levels': '威脅出現的層次',
    'diagram.label': '安全的目標，以及威脅出現的各個層次。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.what': '意思',
    'detail.example': '範例',
    'detail.defense': '典型的防禦',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Viewpoint',
    'group.arch': 'Hardware organization',
    'group.timing': 'Timing needs',
    'group.deploy': 'Deployment',
    'diagram.label': 'Types of computing systems. Select a box to read about it.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.what': 'What it is',
    'detail.example': 'Examples',
    'detail.tradeoff': 'Trade-off',
    'panel.tour': 'Pick a system',
    'tour.intro': 'Each scenario selects the system type that fits it best.',
  },
  'zh-TW': {
    'group.label': '觀點',
    'group.arch': '硬體組織',
    'group.timing': '時間需求',
    'group.deploy': '部署方式',
    'diagram.label': '計算系統的類型。選擇一個方塊來閱讀說明。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.what': '是什麼',
    'detail.example': '例子',
    'detail.tradeoff': '取捨',
    'panel.tour': '挑選系統',
    'tour.intro': '點選情境，會選取最適合它的系統類型。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

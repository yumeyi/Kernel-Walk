import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.caps': 'Capabilities',
    'group.seccomp': 'seccomp',
    'group.layers': 'Layers of a sandbox',
    'diagram.label':
      'Linux capabilities, seccomp, and the layers a sandbox is built from. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.allows': 'What it allows',
    'detail.example': 'Example',
    'detail.caution': 'Keep in mind',
    'detail.does': 'What it does',
    'detail.limits': 'Limits',
    'detail.limitsWhat': 'What it limits',
    'detail.what': 'What it is',
    'detail.cannot': 'What it cannot do',
    'detail.instead': 'Why, and what to use instead',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.caps': 'Linux capabilities',
    'group.seccomp': 'seccomp',
    'group.layers': '沙箱的層次',
    'diagram.label': 'Linux capabilities、seccomp，以及沙箱由哪些層組成。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.allows': '允許什麼',
    'detail.example': '範例',
    'detail.caution': '要注意',
    'detail.does': '它做什麼',
    'detail.limits': '限制',
    'detail.limitsWhat': '它限制什麼',
    'detail.what': '它是什麼',
    'detail.cannot': '它做不到什麼',
    'detail.instead': '原因與替代做法',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

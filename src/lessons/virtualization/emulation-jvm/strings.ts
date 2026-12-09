import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'group.label': 'Topic',
    'group.emulation': 'Emulation',
    'group.jvm': 'The Java virtual machine',
    'diagram.label':
      'Techniques for running foreign code, and the stages of the Java virtual machine. Select a box.',
    'detail.hint': 'Select a box (click, or Tab then Enter).',
    'detail.how': 'How it works',
    'detail.example': 'Examples',
    'detail.tradeoff': 'Trade-off',
    'detail.what': 'What it does',
    'detail.os': 'Compared with an OS',
    'detail.vsEmulation': 'Compared with emulation',
    'detail.note': 'Keep in mind',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the answer in the explorer.',
  },
  'zh-TW': {
    'group.label': '主題',
    'group.emulation': '模擬',
    'group.jvm': 'Java 虛擬機器',
    'diagram.label': '執行外來程式碼的技術，以及 Java 虛擬機器的各個階段。選擇一個方塊。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.how': '運作方式',
    'detail.example': '實例',
    'detail.tradeoff': '取捨',
    'detail.what': '它做什麼',
    'detail.os': '與作業系統相比',
    'detail.vsEmulation': '與模擬相比',
    'detail.note': '要注意',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會在探索器中選取答案。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'sys.label': 'Operating system',
    'sys.linux': 'Linux',
    'sys.windows': 'Windows (NT)',
    'sys.macos': 'macOS (XNU)',
    'sys.android': 'Android',
    'diagram.label':
      'Architecture layers from applications (top) down to the kernel. Select a layer.',
    'detail.hint': 'Select a layer (click, or Tab then Enter).',
    'detail.mode': 'Runs in',
    'detail.user': 'user mode',
    'detail.kernel': 'kernel mode',
    'detail.what': 'What it does',
    'detail.example': 'Examples',
    'detail.note': 'Keep in mind',
    'panel.tour': 'Questions',
    'panel.compare': 'Side by side',
    'tour.intro': 'Each question selects the system and the layer that answers it.',
    'cmp.aspect': 'Aspect',
  },
  'zh-TW': {
    'sys.label': '作業系統',
    'sys.linux': 'Linux',
    'sys.windows': 'Windows（NT）',
    'sys.macos': 'macOS（XNU）',
    'sys.android': 'Android',
    'diagram.label': '由應用程式（上）往下到核心的架構分層。選擇一層。',
    'detail.hint': '選擇一層（點選，或按 Tab 再按 Enter）。',
    'detail.mode': '執行於',
    'detail.user': '使用者模式',
    'detail.kernel': '核心模式',
    'detail.what': '它做什麼',
    'detail.example': '例子',
    'detail.note': '要注意',
    'panel.tour': '問題',
    'panel.compare': '並排比較',
    'tour.intro': '點選問題，會選取系統與能回答它的那一層。',
    'cmp.aspect': '項目',
  },
});

export type StringKey = keyof (typeof strings)['en'];

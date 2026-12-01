import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'tab.label': 'View',
    'tab.layers': 'Layers',
    'tab.disk': 'On disk',
    'tab.memory': 'In memory',
    'diagram.label': 'File-system layers and structures. Select a box to see its role.',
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
    'tab.disk': '磁碟上',
    'tab.memory': '記憶體中',
    'diagram.label': '檔案系統的分層與資料結構。選擇一個方塊，查看它的角色。',
    'detail.hint': '選擇一個方塊（點選，或按 Tab 再按 Enter）。',
    'detail.role': '它做什麼',
    'detail.example': '範例',
    'detail.note': '要注意',
    'panel.tour': '問題',
    'tour.intro': '點選問題，會切換檢視並選取能回答它的方塊。',
  },
});

export type StringKey = keyof (typeof strings)['en'];

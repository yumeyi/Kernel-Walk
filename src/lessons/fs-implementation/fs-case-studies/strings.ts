import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'fs.label': 'File system',
    'fs.ext4': 'ext4 (Linux)',
    'fs.fat': 'FAT / FAT32',
    'fs.ntfs': 'NTFS (Windows)',
    'diagram.label':
      'On-disk layout, in order from the start of the volume. Select a region to see what it holds.',
    'detail.hint': 'Select a region (click, or Tab then Enter).',
    'detail.role': 'What it holds',
    'detail.detail': 'How it works',
    'detail.note': 'Keep in mind',
    'panel.tour': 'Questions',
    'panel.compare': 'Side by side',
    'tour.intro': 'Each question selects the file system and the region that answers it.',
    'cmp.aspect': 'Aspect',
  },
  'zh-TW': {
    'fs.label': '檔案系統',
    'fs.ext4': 'ext4（Linux）',
    'fs.fat': 'FAT / FAT32',
    'fs.ntfs': 'NTFS（Windows）',
    'diagram.label': '磁碟上的配置，依磁碟區開頭起的順序。選擇一個區域，查看它存放什麼。',
    'detail.hint': '選擇一個區域（點選，或按 Tab 再按 Enter）。',
    'detail.role': '存放什麼',
    'detail.detail': '運作方式',
    'detail.note': '要注意',
    'panel.tour': '問題',
    'panel.compare': '並排比較',
    'tour.intro': '點選問題，會切換檔案系統並選取能回答它的區域。',
    'cmp.aspect': '項目',
  },
});

export type StringKey = keyof (typeof strings)['en'];

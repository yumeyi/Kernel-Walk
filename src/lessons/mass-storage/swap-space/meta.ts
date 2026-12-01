import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'swap-space',
  chapter: 'mass-storage',
  order: 50,
  type: 'explorer',
  level: 2,
  title: { en: 'Swap-Space Management', 'zh-TW': '交換空間管理' },
  summary: {
    en: 'Click through where swap space lives (a partition or a file), how the swap map counts the users of each slot, and which pages actually go to swap.',
    'zh-TW':
      '點選交換空間放在哪裡（分割區或檔案）、交換映射表如何計算每個槽的使用者數，以及哪些 page 真的會被換到交換空間。',
  },
  tags: [
    'swap space',
    'swap partition',
    'swap file',
    'swap map',
    'anonymous pages',
    'pagefile',
    '交換空間',
    '匿名分頁', // term-ok: Chinese tag kept as a search keyword
    '分頁檔', // term-ok: Chinese tag kept as a search keyword
  ],
  prerequisites: ['storage-management', 'page-replacement'],
  references: [
    'swapon(8) and swapon(2) manual pages; Linux source mm/swapfile.c; Microsoft documentation on the page file',
  ],
};

export default meta;

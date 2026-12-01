import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'nvm-ssd',
  chapter: 'mass-storage',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'SSDs and Flash Translation', 'zh-TW': 'SSD 與快閃記憶體轉譯層' },
  summary: {
    en: 'Flash can only be written a page at a time and erased a block at a time. See how the flash translation layer remaps writes, how garbage collection copies valid pages and amplifies writes, and how TRIM and wear leveling help.',
    'zh-TW':
      '快閃記憶體只能以頁為單位寫入、以區塊為單位抹除。看快閃記憶體轉譯層如何重新映射寫入、垃圾回收如何複製有效頁而放大寫入，以及 TRIM 與損耗平均如何幫忙。',
  },
  tags: [
    'SSD',
    'NAND flash',
    'FTL',
    'garbage collection',
    'wear leveling',
    'TRIM',
    'write amplification',
    '快閃記憶體',
    '垃圾回收',
    '損耗平均',
  ],
  prerequisites: ['hdd'],
  references: [
    'Agrawal et al. — Design Tradeoffs for SSD Performance, USENIX ATC 2008',
    'NVM Express Base Specification (NVM Express, Inc.)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 44 (Flash-based SSDs)',
  ],
};

export default meta;

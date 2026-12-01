import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'vm-case-studies',
  chapter: 'virtual-memory',
  order: 120,
  type: 'explorer',
  level: 3,
  title: { en: 'Case Studies: Linux and Windows', 'zh-TW': '實例：Linux 與 Windows' },
  summary: {
    en: 'Click through how real systems apply the chapter: Linux’s active and inactive lists with kswapd, Windows’ working sets and page lists, and memory compression.',
    'zh-TW':
      '點選實際系統如何應用本章的概念：Linux 的活躍／非活躍串列與 kswapd、Windows 的工作集與 page 串列，以及記憶體壓縮。',
  },
  tags: [
    'Linux',
    'Windows',
    'kswapd',
    'LRU lists',
    'working set',
    'standby list',
    'zswap',
    'memory compression',
    '工作集',
    '記憶體壓縮',
  ],
  prerequisites: ['page-replacement', 'frame-allocation', 'thrashing', 'page-buffering'],
  references: [
    'Linux kernel documentation — Multi-Gen LRU, zswap, zram, Memory Management, Overcommit Accounting',
    'Yosifovich, Ionescu, Russinovich, Solomon — Windows Internals, 7th ed., Part 1, ch. 5 (Memory Management)',
  ],
};

export default meta;

import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'fs-performance',
  chapter: 'fs-implementation',
  order: 80,
  type: 'sim',
  level: 3,
  title: { en: 'File-System Performance: Caching', 'zh-TW': '檔案系統效能：快取' },
  summary: {
    en: 'Replay file accesses through an LRU block cache and see how read-ahead, free-behind and asynchronous (write-back) writes change hits, disk I/O and total time.',
    'zh-TW':
      '讓檔案存取經過 LRU 區塊快取，看預讀、用後即丟（free-behind）與非同步（write-back）寫入如何改變命中、磁碟 I/O 與總時間。',
  },
  tags: [
    'buffer cache',
    'page cache',
    'read-ahead',
    'free-behind',
    'write-back',
    'write-through',
    'LRU',
    '快取',
  ],
  prerequisites: ['fs-structures', 'page-replacement'],
  references: [
    'Linux kernel documentation — Page cache and readahead; Arpaci-Dusseau — OSTEP ch. 40',
  ],
};

export default meta;

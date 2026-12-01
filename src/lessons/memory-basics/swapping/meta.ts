import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'swapping',
  chapter: 'memory-basics',
  order: 40,
  type: 'sim',
  level: 1,
  title: { en: 'Swapping', 'zh-TW': '交換（Swapping）' },
  summary: {
    en: 'Run more processes than fit in memory by moving whole processes to a backing store and back, see how transfer time dominates, and compare it with swapping only the pages a process actually uses.',
    'zh-TW':
      '把整個行程搬到後備儲存區再搬回來，就能執行超過記憶體容量的行程；觀察傳輸時間如何成為主要成本，並與只交換行程實際用到的 page 相比。',
  },
  tags: [
    'swapping',
    'backing store',
    'swap in',
    'swap out',
    'context switch time',
    'paged swapping',
    '交換',
    '後備儲存區',
    '換入',
    '換出',
  ],
  prerequisites: ['address-binding'],
  references: [
    'Linux man-pages — swapon(2)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 21 (Beyond Physical Memory: Mechanisms)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

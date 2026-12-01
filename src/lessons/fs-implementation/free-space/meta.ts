import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'free-space',
  chapter: 'fs-implementation',
  order: 70,
  type: 'sim',
  level: 2,
  title: { en: 'Free-Space Management', 'zh-TW': '空閒空間管理' },
  summary: {
    en: 'Allocate blocks from the same disk state using a bit vector, a linked free list, grouping and counting, compare how much each structure has to read, and compute the size of a bitmap.',
    'zh-TW':
      '用位元向量、鏈結空閒串列、分組與計數，從同一個磁碟狀態配置區塊，比較各結構需要讀取多少，並計算 bitmap 的大小。',
  },
  tags: [
    'free space',
    'bit vector',
    'bitmap',
    'free list',
    'grouping',
    'counting',
    'allocation',
    '空閒空間',
  ],
  prerequisites: ['allocation-methods'],
  references: [
    'McKusick, Joy, Leffler, Fabry — A Fast File System for UNIX, ACM TOCS 2(3), 1984',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, §40.5 (Free Space Management)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

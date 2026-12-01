import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'access-methods',
  chapter: 'fs-interface',
  order: 40,
  type: 'sim',
  level: 1,
  title: { en: 'Access Methods', 'zh-TW': '存取方法' },
  summary: {
    en: 'Fetch record k from a file of fixed-size records by sequential, direct and indexed access, and count how many blocks each method has to read.',
    'zh-TW':
      '用循序、直接與索引三種存取方法，從固定長度記錄的檔案中取出第 k 筆記錄，並計算各方法需要讀取幾個區塊。',
  },
  tags: [
    'sequential access',
    'direct access',
    'indexed',
    'ISAM',
    'lseek',
    'record',
    '循序存取',
    '直接存取',
  ],
  prerequisites: ['file-concept'],
  references: [
    'POSIX.1-2017 — lseek(3p), pread(3p)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

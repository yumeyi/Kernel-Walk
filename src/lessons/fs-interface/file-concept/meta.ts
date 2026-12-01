import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'file-concept',
  chapter: 'fs-interface',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'The File Concept', 'zh-TW': '檔案概念' },
  summary: {
    en: 'Click through the output of stat() for four kinds of files to see what a file’s attributes mean, where each one is stored, and what the kernel treats as “the file”.',
    'zh-TW':
      '點選四種檔案的 stat() 輸出，了解每個屬性的意義、儲存在哪裡，以及核心眼中的「檔案」到底是什麼。',
  },
  tags: ['file', 'stat', 'inode', 'attributes', 'file type', '檔案', '屬性', '檔案類型'],
  prerequisites: [],
  references: [
    'POSIX.1-2017 — stat(3p), <sys/stat.h>; Linux man-pages — stat(2), inode(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

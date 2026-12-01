import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'open-file-tables',
  chapter: 'fs-interface',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'Open-File Tables', 'zh-TW': '開啟檔案表' },
  summary: {
    en: 'Call open, read, dup, fork and close and watch the per-process descriptor tables, the system-wide open-file table and the inodes change — and see exactly when file offsets are shared.',
    'zh-TW':
      '呼叫 open、read、dup、fork 與 close，觀察每個行程的描述子表、系統層的開啟檔案表與 inode 如何變化，並看出檔案位移量何時被共用。',
  },
  tags: [
    'open',
    'fd',
    'file descriptor',
    'dup',
    'fork',
    'offset',
    'open file description',
    '檔案描述子',
  ],
  prerequisites: ['file-concept'],
  references: [
    'POSIX.1-2017 — open(3p), dup(3p), fork(3p); Linux man-pages — open(2), fcntl(2) (open file description)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

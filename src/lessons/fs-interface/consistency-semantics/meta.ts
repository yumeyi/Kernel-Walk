import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'consistency-semantics',
  chapter: 'fs-interface',
  order: 80,
  type: 'sim',
  level: 2,
  title: { en: 'Sharing and Consistency Semantics', 'zh-TW': '共享與一致性語意' },
  summary: {
    en: 'Two users open one shared file. Under UNIX, session and immutable-file semantics, find out when each user sees the other’s writes and when an update gets lost.',
    'zh-TW':
      '兩位使用者開啟同一個共享檔案。在 UNIX、session 與不可變檔案三種語意下，看各自何時看得到對方的寫入、何時更新會遺失。',
  },
  tags: [
    'consistency semantics',
    'UNIX semantics',
    'session semantics',
    'AFS',
    'immutable files',
    'lost update',
    '一致性語意',
  ],
  prerequisites: ['open-file-tables'],
  references: [
    'Howard et al. — Scale and Performance in a Distributed File System (AFS), ACM TOCS 6(1), 1988; POSIX.1-2017 — write(3p) read/write consistency',
  ],
};

export default meta;

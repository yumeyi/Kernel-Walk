import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'journaling',
  chapter: 'fs-implementation',
  order: 90,
  type: 'sim',
  level: 2,
  title: {
    en: 'Consistency and Recovery: fsck and Journaling',
    'zh-TW': '一致性與復原：fsck 與日誌',
  },
  summary: {
    en: 'Crash a file system in the middle of appending a block. See what an unprotected update leaves behind, what fsck can and cannot repair, and how a write-ahead journal makes the update all-or-nothing.',
    'zh-TW':
      '在附加一個區塊的過程中讓檔案系統當機。看沒有保護的更新留下什麼、fsck 能修復與不能修復什麼，以及預寫式日誌如何讓更新變成「全有或全無」。',
  },
  tags: [
    'journaling',
    'write-ahead log',
    'fsck',
    'crash consistency',
    'checkpoint',
    'redo',
    'ext3',
    '日誌',
    '一致性',
  ],
  prerequisites: ['fs-structures', 'free-space'],
  references: [
    'Hagmann — Reimplementing the Cedar File System Using Logging and Group Commit, SOSP 1987',
    'Linux kernel documentation — filesystems/ext4 (Journal (jbd2))',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 42 (Crash Consistency: FSCK and Journaling)',
  ],
};

export default meta;

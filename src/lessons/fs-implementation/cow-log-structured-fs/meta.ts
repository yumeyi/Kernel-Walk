import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'cow-log-structured-fs',
  chapter: 'fs-implementation',
  order: 100,
  type: 'sim',
  level: 3,
  title: {
    en: 'Copy-on-Write and Log-Structured File Systems',
    'zh-TW': '寫入時複製與 log-structured 檔案系統',
  },
  summary: {
    en: 'Update a copy-on-write tree and watch path copying and free snapshots, then append blocks to a log-structured disk and watch segments fill up with dead blocks until the cleaner has to copy live data.',
    'zh-TW':
      '更新一棵寫入時複製的樹，看路徑複製與免費的快照；再把區塊附加到 log-structured 磁碟，看 segment 被死區塊填滿，直到清理程式必須複製仍存活的資料。',
  },
  tags: [
    'copy-on-write',
    'COW',
    'snapshot',
    'log-structured',
    'segment cleaning',
    'write amplification',
    'ZFS',
    'Btrfs',
    'LFS',
  ],
  prerequisites: ['journaling', 'free-space'],
  references: [
    'Rosenblum, Ousterhout — The Design and Implementation of a Log-Structured File System, ACM TOCS 10(1), 1992; Arpaci-Dusseau — OSTEP ch. 43',
  ],
};

export default meta;

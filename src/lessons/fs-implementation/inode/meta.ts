import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'inode',
  chapter: 'fs-implementation',
  order: 60,
  type: 'calc',
  level: 2,
  title: { en: 'The UNIX Inode and Multilevel Index', 'zh-TW': 'UNIX inode 與多層索引' },
  summary: {
    en: 'Change the block size, pointer size and number of direct pointers to see the maximum file size of a UNIX-style inode, and find out which pointer level — and how many disk reads — a given file offset needs.',
    'zh-TW':
      '調整區塊大小、指標大小與直接指標數，看 UNIX 風格 inode 的最大檔案大小，並找出某個檔案位移量需要哪一層指標、幾次磁碟讀取。',
  },
  tags: [
    'inode',
    'indirect block',
    'direct pointer',
    'maximum file size',
    'multilevel index',
    'ext2',
    '多層索引',
  ],
  prerequisites: ['allocation-methods'],
  references: [
    'Ritchie, Thompson — The UNIX Time-Sharing System, CACM 17(7), 1974; revised in Bell System Technical Journal 57(6), 1978',
    'Linux kernel documentation — filesystems/ext4 (Index Nodes)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 40 (The Multi-Level Index)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

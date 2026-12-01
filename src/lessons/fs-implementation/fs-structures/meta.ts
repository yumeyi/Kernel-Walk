import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'fs-structures',
  chapter: 'fs-implementation',
  order: 10,
  type: 'explorer',
  level: 2,
  title: { en: 'File-System Layers and Structures', 'zh-TW': '檔案系統的分層與資料結構' },
  summary: {
    en: 'Explore the layers between an application and the disk, the structures a file system keeps on disk, and the tables it keeps in memory while files are open.',
    'zh-TW':
      '探索應用程式與磁碟之間的各層、檔案系統存在磁碟上的結構，以及檔案開啟時保存在記憶體中的表格。',
  },
  tags: [
    'file system',
    'layers',
    'superblock',
    'inode',
    'FCB',
    'boot block',
    'mount table',
    '檔案系統',
  ],
  prerequisites: ['file-concept', 'open-file-tables'],
  references: [
    'Ritchie, Thompson — The UNIX Time-Sharing System, CACM 17(7), 1974',
    'Linux kernel documentation — filesystems/vfs (Overview of the Linux Virtual File System)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 40 (File System Implementation)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

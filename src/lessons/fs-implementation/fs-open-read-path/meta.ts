import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'fs-open-read-path',
  chapter: 'fs-implementation',
  order: 20,
  type: 'step',
  level: 2,
  title: { en: 'The open() and read() Path', 'zh-TW': 'open() 與 read() 的路徑' },
  summary: {
    en: 'Follow open("/home/me/a.txt") and read() down through the directory lookups, inode loads, open-file tables and data-block reads, and count the disk reads with cold and warm caches.',
    'zh-TW':
      '跟著 open("/home/me/a.txt") 與 read() 一路走過目錄查找、inode 載入、開啟檔案表與資料區塊讀取，並比較快取冷與熱時的磁碟讀取次數。',
  },
  tags: ['open', 'read', 'path resolution', 'namei', 'dentry', 'inode', 'disk reads', '路徑解析'],
  prerequisites: ['fs-structures', 'directory-structures'],
  references: [
    'Linux kernel documentation — filesystems/vfs (Overview of the Linux Virtual File System)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 40 (Reading a File From Disk)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

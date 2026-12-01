import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'vfs',
  chapter: 'fs-implementation',
  order: 30,
  type: 'step',
  level: 2,
  title: { en: 'The Virtual File System (VFS)', 'zh-TW': '虛擬檔案系統（VFS）' },
  summary: {
    en: 'Watch one read() call get dispatched through a table of function pointers to ext4, FAT or NFS, and meet the four VFS objects: superblock, inode, dentry and file.',
    'zh-TW':
      '看一次 read() 呼叫如何經由函式指標表分派到 ext4、FAT 或 NFS，並認識 VFS 的四種物件：superblock、inode、dentry 與 file。',
  },
  tags: [
    'VFS',
    'function pointers',
    'file_operations',
    'superblock',
    'inode',
    'dentry',
    'ext4',
    'NFS',
    '虛擬檔案系統',
  ],
  prerequisites: ['fs-structures'],
  references: [
    'Linux kernel documentation — Overview of the Linux Virtual File System (vfs.rst)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

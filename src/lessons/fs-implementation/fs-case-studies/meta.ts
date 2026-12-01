import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'fs-case-studies',
  chapter: 'fs-implementation',
  order: 110,
  type: 'explorer',
  level: 2,
  title: { en: 'Case Studies: ext4, FAT and NTFS', 'zh-TW': '實例：ext4、FAT 與 NTFS' },
  summary: {
    en: 'Compare the on-disk layouts of ext4, FAT and NTFS region by region, and see how each answers the design questions of allocation, free space, directories and crash safety.',
    'zh-TW':
      '逐區比較 ext4、FAT 與 NTFS 在磁碟上的配置，看各自如何回答配置、空閒空間、目錄與當機安全等設計問題。',
  },
  tags: ['ext4', 'FAT', 'FAT32', 'NTFS', 'MFT', 'block group', 'extent', 'journal', '檔案系統實例'],
  prerequisites: ['fs-structures', 'allocation-methods', 'journaling'],
  references: [
    'Linux kernel documentation — ext4 Data Structures and Algorithms; Microsoft — FAT32 File System Specification; Russon & Fledel — NTFS Documentation',
  ],
};

export default meta;

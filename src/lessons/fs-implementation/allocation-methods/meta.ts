import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'allocation-methods',
  chapter: 'fs-implementation',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'File Allocation Methods', 'zh-TW': '檔案配置方法' },
  summary: {
    en: 'Create, grow, delete and read files on a small disk under contiguous, extent, linked, FAT and indexed allocation, and compare fragmentation and read cost.',
    'zh-TW':
      '在小型磁碟上以連續、extent、鏈結、FAT 與索引配置建立、擴充、刪除與讀取檔案，比較碎片與讀取成本。',
  },
  tags: [
    'file allocation',
    'contiguous',
    'linked',
    'FAT',
    'indexed',
    'extent',
    'inode',
    '檔案配置',
  ],
  prerequisites: ['fs-structures'],
  references: [
    'Microsoft — FAT specification overview; ext4 documentation (extents)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 40 (File System Implementation)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'directory-implementation',
  chapter: 'fs-implementation',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Directory Implementation', 'zh-TW': '目錄實作' },
  summary: {
    en: 'Look up a name in a directory stored as a linear list, a hash table and a B+ tree, and watch how the number of comparisons and block reads grows with the directory size.',
    'zh-TW':
      '在以線性串列、雜湊表與 B+ 樹儲存的目錄中查找名稱，觀察比較次數與區塊讀取次數如何隨目錄大小增長。',
  },
  tags: ['directory', 'linear list', 'hash table', 'B-tree', 'lookup', 'ext4 htree', '目錄實作'],
  prerequisites: ['directory-structures', 'fs-structures'],
  references: [
    'Linux kernel documentation — ext4 directory indexing (htree); Apple — APFS reference (B-tree directories)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

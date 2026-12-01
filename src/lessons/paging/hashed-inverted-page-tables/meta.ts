import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'hashed-inverted-page-tables',
  chapter: 'paging',
  order: 60,
  type: 'sim',
  level: 3,
  title: {
    en: 'Hashed and Inverted Page Tables',
    'zh-TW': 'Hashed page table 與 inverted page table',
  },
  summary: {
    en: 'Look pages up in a hashed page table, in an inverted page table with a linear search, and in an inverted table with a hash anchor, and count the comparisons each one needs.',
    'zh-TW':
      '在 hashed page table、線性搜尋的 inverted page table，以及有雜湊索引的 inverted page table 中查找 page，並比較各自需要的比較次數。',
  },
  tags: [
    'hashed page table',
    'inverted page table',
    'hash chain',
    'page table',
    '雜湊頁表', // term-ok: zh search tag
    '反向頁表', // term-ok: zh search tag
    '頁表', // term-ok: zh search tag
    '位址轉換',
  ],
  prerequisites: ['paging-translation', 'hierarchical-paging'],
  references: [
    'Jacob, Mudge — A Look at Several Memory Management Units, TLB-Refill Mechanisms, and Page Table Organizations, ASPLOS 1998',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;

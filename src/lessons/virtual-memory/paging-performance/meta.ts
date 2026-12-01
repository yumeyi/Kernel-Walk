import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'paging-performance',
  chapter: 'virtual-memory',
  order: 20,
  type: 'calc',
  level: 1,
  title: { en: 'Demand-Paging Performance', 'zh-TW': 'Demand paging 的效能' },
  summary: {
    en: 'Effective access time = (1 − p) · ma + p · pft. See how even one page fault in a thousand accesses makes memory dozens of times slower.',
    'zh-TW':
      '有效存取時間 = (1 − p) · ma + p · pft。看看每一千次存取只要發生一次 page fault，記憶體就會慢上數十倍。',
  },
  tags: [
    'virtual memory',
    'demand paging',
    'page fault',
    'EAT',
    'effective access time',
    '分頁錯誤', // term-ok: zh search alias
    '有效存取時間',
  ],
  prerequisites: ['demand-paging'],
  references: [
    'Denning — Virtual Memory, ACM Computing Surveys 2(3), 1970',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
